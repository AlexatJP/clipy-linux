import Gio from 'gi://Gio';
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const TYPE = St.ClipboardType.CLIPBOARD;
const KEY = 'clipy-history';
const terminal = /ptyxis|gnome-terminal|org.gnome.console|kgx|kitty|tilix|xfce4-terminal|mate-terminal|konsole|terminator|ghostty|wezterm|alacritty|foot|terminal/i;

export default class Clipy extends Extension {
    enable() {
        this.settings = this.getSettings();
        this.history = [];
        this.paused = false;
        this.clip = St.Clipboard.get_default();
        this.selection = global.display.get_selection();
        this.button = new PanelMenu.Button(0.5, 'Clipy');
        this.button.add_child(new St.Icon({icon_name:'edit-paste-symbolic', style_class:'system-status-icon'}));
        Main.panel.addToStatusArea(this.uuid, this.button);
        const menu = this.button.menu;
        this.file = Gio.File.new_for_path(GLib.build_filenamev([GLib.get_user_data_dir(),'clipy-local','history.json']));
        this.loadHistory();
        this.settings.connectObject('changed::persist', () => this.saveHistory(),
            'changed::limit', () => this.trim(),
            'changed::images', () => {
                if (!this.settings.get_boolean('images')) {
                    this.history = this.history.filter(x => typeof x === 'string');
                    this.token = null;
                    this.rows.removeAll();
                    this.visible = [];
                }
            }, this.button);
        const header = new PopupMenu.PopupBaseMenuItem({reactive:false,can_focus:false});
        this.search = new St.Entry({hint_text:'搜索历史、收藏和片段…',can_focus:true,x_expand:true,style:'min-width: 310px;'});
        header.add_child(this.search);
        menu.addMenuItem(header);
        this.rows = new PopupMenu.PopupMenuSection();
        menu.addMenuItem(this.rows);
        this.search.clutter_text.connect('text-changed', () => this.render());
        this.search.clutter_text.connect('activate', () => {
            if (this.visible.length) this.choose(this.visible[0]);
        });
        menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        const options = new PopupMenu.PopupSubMenuMenuItem('剪贴板选项');
        menu.addMenuItem(options);
        for (const [label,key] of [['默认粘贴纯文本','plain'],['选择后自动粘贴','auto'],['记录图片','images']]) {
            const sw = new PopupMenu.PopupSwitchMenuItem(label, this.settings.get_boolean(key));
            sw.connect('toggled', (_,v) => this.settings.set_boolean(key,v));
            this.settings.connectObject('changed::'+key,()=>sw.setToggleState(this.settings.get_boolean(key)),sw);
            options.menu.addMenuItem(sw);
        }
        options.menu.addAction('清空历史（保留收藏）', () => {
            this.history = [];
            this.token = null;
            this.saveHistory();
            this.render();
        });
        options.menu.addAction('清空收藏', () => {
            this.settings.reset('favorites');
            this.render();
        });
        const pause = new PopupMenu.PopupSwitchMenuItem('暂停记录和转换', false);
        pause.connect('toggled', (_, value) => {
            this.paused = value;
            this.token = null;
        });
        menu.addMenuItem(pause);
        menu.addAction('设置与常用片段', () => this.openPreferences(), 'preferences-system-symbolic');
        menu.connect('open-state-changed', (_, open) => {
            if (open) {
                this.cancelPaste();
                this.target = global.display.focus_window;
                this.search.set_text('');
                this.render();
            }
        });
        menu.actor.connect('captured-event::key', (_, event) => {
            if (event.type() !== Clutter.EventType.KEY_PRESS ||
                global.stage.get_key_focus() === this.search.clutter_text)
                return Clutter.EVENT_PROPAGATE;
            if (event.get_key_symbol() === Clutter.KEY_slash) {
                this.search.clutter_text.grab_key_focus();
                return Clutter.EVENT_STOP;
            }
            const i = event.get_key_symbol() - Clutter.KEY_1;
            if (i < 0 || i >= this.visible.length) return Clutter.EVENT_PROPAGATE;
            this.choose(this.visible[i]);
            return Clutter.EVENT_STOP;
        });
        this.signal = this.selection.connect('owner-changed', (_, type, owner) => {
            if (type !== Meta.SelectionType.SELECTION_CLIPBOARD) return;
            this.token = null;
            if (owner && !this.paused) this.read();
        });
        Main.wm.addKeybinding(KEY, this.settings, Meta.KeyBindingFlags.NONE,
            Shell.ActionMode.NORMAL, () => menu.toggle());
    }

    read() {
        const formats = this.clip.get_mimetypes(TYPE) ?? [];
        if (formats.some(f => /password|sensitive|secret|kde-passwordManagerHint|x-special\/gnome-copied-files|text\/uri-list/i.test(f))) return;
        const mime=formats.find(f=>['image/png','image/jpeg','image/webp'].includes(f));
        if (mime && !formats.some(f=>/text\/html/i.test(f))) {
            if (!this.settings.get_boolean('images')) return;
            const marker=this.token={};
            const stream=Gio.MemoryOutputStream.new_resizable();
            this.selection.transfer_async(Meta.SelectionType.SELECTION_CLIPBOARD,mime,8388609,stream,null,(selection,result)=>{
                try {
                    selection.transfer_finish(result);
                    stream.close(null);
                    if(this.token===marker && stream.get_data_size()>0 && stream.get_data_size()<=8388608)
                        this.remember({mime,bytes:stream.steal_as_bytes()});
                } catch { stream.close(null); }
            });
            return;
        }
        const rich = formats.some(f => /text\/rich|gtk-text-buffer|html|rtf|richtext|rich text format/i.test(f));
        const token = this.token = {};
        this.clip.get_text(TYPE, (_, text) => {
            if (this.token !== token || !text || text.length > 262144) return;
            this.remember(text);
            if (rich && this.settings.get_boolean('plain'))
                this.clip.set_text(TYPE, text);
        });
    }

    loadHistory() {
        if (!this.settings.get_boolean('persist') || !this.file.query_exists(null)) return;
        try {
            const data = JSON.parse(new TextDecoder().decode(this.file.load_contents(null)[1]));
            this.history = data.filter(t=>typeof t==='string' && t && t.length<=262144)
                .slice(0,this.settings.get_int('limit'));
        } catch { console.warn('Clipy: 无法加载本地历史'); }
    }

    saveHistory() {
        try {
            if (!this.settings.get_boolean('persist') || !this.history.length) {
                if (this.file.query_exists(null)) this.file.delete(null);
                return;
            }
            GLib.mkdir_with_parents(this.file.get_parent().get_path(),0o700);
            const texts = this.history.filter(t=>typeof t==='string');
            this.file.replace_contents(new TextEncoder().encode(JSON.stringify(texts)),null,false,
                Gio.FileCreateFlags.PRIVATE | Gio.FileCreateFlags.REPLACE_DESTINATION,null);
        } catch { Main.notify('Clipy','无法更新本地历史文件，请检查目录权限'); }
    }

    trim() {
        let images=0, chars=0;
        this.history=this.history.slice(0,this.settings.get_int('limit')).filter(t=>{
            if (typeof t==='string') return (chars+=t.length)<=1048576;
            return (images+=t.bytes.get_size())<=32*1024*1024;
        });
        this.saveHistory();
    }

    remember(text) {
        if (this.history[0] === text) return;
        this.history = [text, ...this.history.filter(t => t !== text &&
            !(t.bytes && text.bytes && t.bytes.equal(text.bytes)))];
        this.trim();
    }

    render() {
        this.rows.removeAll();
        const q=this.search.get_text().trim().toLowerCase();
        const fav=this.settings.get_strv('favorites');
        const folders=new Map();
        for (const raw of this.settings.get_strv('snippets')) {
            let group,title,value;
            try { [group,title,value]=JSON.parse(raw); } catch { continue; }
            if (![group,title,value].every(v=>typeof v==="string")) continue;
            if (!folders.has(group)) folders.set(group,[]);
            folders.get(group).push({title,value});
        }
        const matches=t=>typeof t==='string'?t.toLowerCase().includes(q):('图片 '+t.mime).includes(q);
        const items=this.history.filter(matches);
        if (q) {
            for (const t of fav) if (matches(t) && !items.includes(t)) items.push(t);
            for (const [g,list] of folders) for (const {title,value} of list)
                if (matches(g+' '+title+' '+value) && !items.includes(value)) items.push(value);
        }
        const group=(parent,title)=>{
            const sub=new PopupMenu.PopupSubMenuMenuItem(title);
            parent.addMenuItem(sub);
            return sub.menu;
        };
        const add=(menu,t,prefix='',title='')=>{
            const image=typeof t!=='string';
            const chars=Array.from((title || (image?'图片 · '+t.mime.slice(6).toUpperCase()+' · '+Math.ceil(t.bytes.get_size()/1024)+' KB':t)).slice(0,160).replace(/\s+/g,' ').trim());
            const row=menu.addAction(prefix+(chars.slice(0,30).join('')||'空白字符')+(chars.length>30?'…':''),()=>this.choose(t));
            if (image) {
                row.add_child(new St.Icon({gicon:Gio.BytesIcon.new(t.bytes),icon_size:32}));
            } else if (!title && t.length<=4096) {
                const star=new St.Button({label:fav.includes(t)?'★':'☆',can_focus:true,style:'padding: 0 6px;',accessible_name:'切换收藏'});
                row.label.x_expand=true;
                row.add_child(star);
                star.connect('clicked',()=>{
                    const list=this.settings.get_strv('favorites');
                    const next=list.includes(t)?list.filter(x=>x!==t):[t,...list];
                    if (new TextEncoder().encode(JSON.stringify(next)).length>48000) {
                        Main.notify('Clipy','收藏已满，请先移除部分收藏');
                        return;
                    }
                    this.settings.set_strv('favorites',next);
                    star.label=next.includes(t)?'★':'☆';
                });
            }
        };
        this.visible=items.slice(0,9);
        if (!items.length) this.rows.addMenuItem(new PopupMenu.PopupMenuItem(q?'没有匹配项':'暂无历史记录',{reactive:false}));
        this.visible.forEach((t,i)=>add(this.rows,t,(i+1)+'   '));
        if (items.length>9) {
            const more=group(this.rows,'更多记录  ·  '+(items.length-9));
            for(let i=9;i<items.length;i+=9) {
                const page=group(more,(i+1)+' – '+Math.min(i+9,items.length));
                items.slice(i,i+9).forEach((t,j)=>add(page,t,(i+j+1)+'   '));
            }
        }
        if (!q && fav.length) {
            const menu=group(this.rows,'★  收藏');
            fav.forEach(t=>add(menu,t));
        }
        if (!q && folders.size) {
            const menu=group(this.rows,'常用片段');
            for (const [name,list] of folders) {
                const sub=group(menu,name);
                for (const {title,value} of list) add(sub,value,'',title);
            }
        }
    }

    choose(text) {
        const target = this.target;
        this.button.menu.close(false);
        if (!this.paused) this.remember(text);
        if (typeof text === "string") this.clip.set_text(TYPE,text);
        else this.clip.set_content(TYPE,text.mime,text.bytes);
        if (!target || !this.settings.get_boolean('auto')) return;
        const id = target.get_wm_class() ?? '';
        if (/xterm|urxvt/i.test(id)) return;
        const chord = terminal.test(id) ? [97,42,47] : [97,47];
        this.cancelPaste();
        let tries = 0;
        this.timer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 45, () => {
            const mods = global.get_pointer()[2];
            if (++tries < 16 && (mods & (Clutter.ModifierType.MOD1_MASK |
                Clutter.ModifierType.CONTROL_MASK | Clutter.ModifierType.SHIFT_MASK |
                Clutter.ModifierType.SUPER_MASK))) return GLib.SOURCE_CONTINUE;
            this.timer = 0;
            if (tries < 16 && global.display.focus_window === target &&
                !Main.sessionMode.isLocked && !global.stage.get_key_focus()) {
                this.keyboard ??= global.stage.context.get_backend().get_default_seat()
                    .create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);
                // Linux evdev right Ctrl avoids swap_lwin_lctl.
                const held = [];
                try {
                    for (const key of chord) {
                        this.keyboard.notify_key(GLib.get_monotonic_time(),key,Clutter.KeyState.PRESSED);
                        held.push(key);
                    }
                } finally {
                    for (const key of held.reverse())
                        this.keyboard.notify_key(GLib.get_monotonic_time(),key,Clutter.KeyState.RELEASED);
                }
            }
            return GLib.SOURCE_REMOVE;
        });
    }

    cancelPaste() {
        if (this.timer) GLib.Source.remove(this.timer);
        this.timer = 0;
    }

    disable() {
        this.cancelPaste();
        this.token = null;
        Main.wm.removeKeybinding(KEY);
        this.selection.disconnect(this.signal);
        this.button.destroy();
        this.history = this.visible = this.target = this.keyboard = null;
        this.search = this.file = this.button = this.rows = this.selection = this.clip = this.settings = null;
    }
}
