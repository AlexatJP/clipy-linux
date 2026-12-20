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
        this.rows = new PopupMenu.PopupMenuSection();
        menu.addMenuItem(this.rows);
        menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        for (const [label, key] of [['默认粘贴纯文本','plain'], ['选择后自动粘贴','auto']]) {
            const sw = new PopupMenu.PopupSwitchMenuItem(label, this.settings.get_boolean(key));
            sw.connect('toggled', (_, value) => this.settings.set_boolean(key, value));
            menu.addMenuItem(sw);
        }
        const pause = new PopupMenu.PopupSwitchMenuItem('暂停记录和转换', false);
        pause.connect('toggled', (_, value) => {
            this.paused = value;
            this.token = null;
        });
        menu.addMenuItem(pause);
        menu.addAction('清空历史', () => {
            this.history = [];
            this.token = null;
            this.rows.removeAll();
            this.visible = [];
        });
        menu.connect('open-state-changed', (_, open) => {
            if (open) {
                this.cancelPaste();
                this.target = global.display.focus_window;
                this.render();
            }
        });
        menu.actor.connect('captured-event::key', (_, event) => {
            if (event.type() !== Clutter.EventType.KEY_PRESS)
                return Clutter.EVENT_PROPAGATE;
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
        if (formats.some(f => /password|sensitive|secret|kde-passwordManagerHint|x-special\/gnome-copied-files|text\/uri-list|^image\//i.test(f))) return;
        const rich = formats.some(f => /text\/rich|gtk-text-buffer|html|rtf|richtext|rich text format/i.test(f));
        const token = this.token = {};
        this.clip.get_text(TYPE, (_, text) => {
            if (this.token !== token || !text || text.length > 262144) return;
            this.remember(text);
            if (rich && this.settings.get_boolean('plain'))
                this.clip.set_text(TYPE, text);
        });
    }

    remember(text) {
        this.history = [text, ...this.history.filter(t => t !== text)].slice(0, 30);
    }

    render() {
        this.rows.removeAll();
        this.visible = this.history.slice(0, 9);
        if (!this.visible.length)
            this.rows.addMenuItem(new PopupMenu.PopupMenuItem('复制文字后将在这里显示', {reactive:false}));
        const add = (menu, text, i) => {
            const chars = Array.from(text.slice(0,160).replace(/\s+/g,' ').trim());
            const preview = chars.slice(0,32).join('') || '空白字符';
            menu.addAction((i+1)+'   '+preview+(chars.length>32 || text.length>160?'…':''), () => this.choose(text));
        };
        this.visible.forEach((text,i) => add(this.rows,text,i));
        for (let start=9; start<this.history.length; start+=9) {
            const end = Math.min(start+9,this.history.length);
            const group = new PopupMenu.PopupSubMenuMenuItem('历史记录   '+(start+1)+' – '+end);
            this.rows.addMenuItem(group);
            this.history.slice(start,end).forEach((text,i) => add(group.menu,text,start+i));
        }
    }

    choose(text) {
        const target = this.target;
        this.button.menu.close(false);
        if (!this.paused) this.remember(text);
        this.clip.set_text(TYPE, text);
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
        this.button = this.rows = this.selection = this.clip = this.settings = null;
    }
}
