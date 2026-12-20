import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';
import Gio from 'gi://Gio';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class Preferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings=this.getSettings();
        const page=new Adw.PreferencesPage({title:'剪贴板',icon_name:'edit-paste-symbolic'});
        window.add(page);
        const group=new Adw.PreferencesGroup({title:'剪贴板',description:'Option + V 打开历史，按 / 搜索，按数字 1–9 选择。'});
        page.add(group);
        for (const [key,title,subtitle] of [
            ['plain','默认粘贴纯文本','复制时移除支持的富文本格式，影响所有应用。'],
            ['auto','选择后自动粘贴','关闭后只更新剪贴板。'],
            ['images','记录图片','最多 8 MiB / 张，仅保存在内存中。'],
            ['persist','跨登录保存文本历史','本地明文保存，可能包含敏感信息。关闭即删除历史文件，收藏与片段另存。']]) {
            const row=new Adw.SwitchRow({title,subtitle});
            settings.bind(key,row,'active',Gio.SettingsBindFlags.DEFAULT);
            group.add(row);
        }
        const limit=Adw.SpinRow.new_with_range(10,90,1);
        limit.title='历史条数上限';
        settings.bind('limit',limit,'value',Gio.SettingsBindFlags.DEFAULT);
        group.add(limit);
        const snippets=new Adw.PreferencesPage({title:'常用片段',icon_name:'document-edit-symbolic'});
        window.add(snippets);
        const form=new Adw.PreferencesGroup({title:'编辑片段',description:'相同分组和名称会覆盖已有内容。片段明文保存在本机，请勿保存密码。'});
        snippets.add(form);
        const folder=new Adw.EntryRow({title:'分组',text:'常用'});
        const title=new Adw.EntryRow({title:'名称'});
        const body=new Gtk.TextView({wrap_mode:Gtk.WrapMode.WORD_CHAR,top_margin:10,left_margin:10,right_margin:10,bottom_margin:10});
        const box=new Gtk.ScrolledWindow({child:body,min_content_height:120});
        const save=new Gtk.Button({label:'保存片段',css_classes:['suggested-action']});
        const status=new Gtk.Label({wrap:true});
        for (const w of [folder,title,box,save,status]) form.add(w);
        const list=new Adw.PreferencesGroup({title:'已保存'});
        snippets.add(list);
        let rows=[];
        function refresh() {
            rows.forEach(row=>list.remove(row));
            rows=settings.get_strv('snippets').map(raw=>{
                const [g,n,t]=JSON.parse(raw);
                const row=new Adw.ActionRow({title:n,subtitle:g,use_markup:false});
                for(const [icon,label,fn] of [
                    ['document-edit-symbolic','编辑',()=>{folder.text=g; title.text=n; body.buffer.text=t; status.label='';}],
                    ['user-trash-symbolic','删除',()=>{settings.set_strv('snippets',settings.get_strv('snippets').filter(x=>x!==raw));refresh();}]]) {
                    const b=new Gtk.Button({icon_name:icon,tooltip_text:label,valign:Gtk.Align.CENTER,css_classes:['flat']});
                    b.connect('clicked',fn);
                    row.add_suffix(b);
                }
                list.add(row);
                return row;
            });
        }
        save.connect('clicked',()=>{
            const g=folder.text.trim()||'常用', n=title.text.trim(), t=body.buffer.text;
            if(!n || !t){status.label='请填写名称和正文';return;}
            const data=settings.get_strv('snippets').filter(x=>{
                const [a,b]=JSON.parse(x);
                return a!==g || b!==n;
            });
            data.unshift(JSON.stringify([g,n,t]));
            if(new TextEncoder().encode(JSON.stringify(data)).length>48000){status.label='片段总容量已满';return;}
            settings.set_strv('snippets',data);
            refresh();
            title.text=body.buffer.text='';
            status.label='已保存';
        });
        refresh();
    }
}
