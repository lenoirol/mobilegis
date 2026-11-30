/** Tài khoản: đăng nhập / đăng ký; khi đã đăng nhập: hồ sơ, đổi mật khẩu, gửi góp ý, tự xóa tài khoản, đăng xuất. Mật khẩu chỉ gửi qua HTTPS tới máy chủ, không lưu trên máy. */
import {useEffect, useState} from 'react';
import {Alert, TextInput, View} from 'react-native';
import {Btn, Callout, Card, PageBar, Screen, Seg, T} from '@/ui/kit';
import {C, R} from '@/ui/theme';
import {loadSession, login, logout, onSession, post, register, session} from '@/lib/api';

const input = {backgroundColor: C.surface, borderWidth: 1, borderColor: C.line2, borderRadius: R, padding: 12, fontSize: 15, color: C.ink} as const;
export default function Account() {
  const [user, setUser] = useState(session.user), [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState(''), [name, setName] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => onSession(() => setUser(session.user)), []);
  const submit = async () => {
    setErr(''); setBusy(true);
    try { if (tab === 'login') await login(email.trim(), pw); else await register(email.trim(), name.trim(), pw); setPw(''); }
    catch (e: any) { setErr(e.message || 'Không thực hiện được.'); }
    setBusy(false);
  };
  return (
    <View style={{flex: 1, backgroundColor: C.bg}}>
      <PageBar title="Tài khoản" back />
      <Screen>
        <Callout>Ai cũng xem được bản đồ, xếp hạng, dự báo và thống kê mà không cần tài khoản. Tài khoản dùng để gửi góp ý cho nhóm.</Callout>
        {user ? <Card>
          <T s={18} w="800">{user.display_name}</T><T s={13.5} color={C.ink3}>{user.email} · {user.role === 'admin' ? 'quản trị viên' : 'người dùng'}</T>
          <Btn label="Đăng xuất" tone="primary" onPress={() => logout()} />
        </Card> : null}
        {user ? <Feedback /> : null}
        {user ? <ChangePassword /> : null}
        {user ? <DeleteAccount /> : null}
        {user ? null : <Card>
          <Seg options={[{value: 'login', label: 'Đăng nhập'}, {value: 'register', label: 'Đăng ký'}]} value={tab} onChange={v => setTab(v as any)} />
          <TextInput style={input} value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholderTextColor={C.ink3} />
          {tab === 'register' && <TextInput style={input} value={name} onChangeText={setName} placeholder="Tên hiển thị" placeholderTextColor={C.ink3} />}
          <TextInput style={input} value={pw} onChangeText={setPw} placeholder="Mật khẩu" secureTextEntry autoComplete={tab === 'login' ? 'password' : 'new-password'} placeholderTextColor={C.ink3} />
          {err ? <T s={13} w="700" color={C.err}>{err}</T> : null}
          <Btn tone="primary" label={busy ? 'Đang gửi…' : tab === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'} disabled={busy || !email || !pw} onPress={submit} />
          <T s={12} color={C.ink3}>Máy chủ miễn phí có thể mất khoảng 1 phút để khởi động ở lần đầu.</T>
        </Card>}
      </Screen>
    </View>
  );
}

/** Một biểu mẫu nhỏ gửi lên máy chủ, hiện lỗi hoặc thông báo xong ngay dưới nút. */
function useSend() {
  const [msg, setMsg] = useState<{ok: boolean; text: string} | null>(null), [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>, okText: string) => {
    setMsg(null); setBusy(true);
    try { await fn(); setMsg({ok: true, text: okText}); return true; }
    catch (e: any) { setMsg({ok: false, text: e.message || 'Không thực hiện được.'}); return false; }
    finally { setBusy(false); }
  };
  const note = msg ? <T s={13} w="700" color={msg.ok ? C.accent2 : C.err}>{msg.text}</T> : null;
  return {run, busy, note};
}

const KINDS = [{value: 'suggestion', label: 'Đề xuất'}, {value: 'data_error', label: 'Lỗi số liệu'}, {value: 'ui_error', label: 'Lỗi giao diện'}];
function Feedback() {
  const [kind, setKind] = useState('suggestion'), [text, setText] = useState(''), {run, busy, note} = useSend();
  const send = async () => { if (await run(() => post('/api/feedback', {kind, message: text.trim()}), 'Đã gửi góp ý. Cảm ơn bạn!')) setText(''); };
  return <Card>
    <T s={16} w="800">Gửi góp ý</T>
    <Seg options={KINDS} value={kind} onChange={setKind} />
    <TextInput style={[input, {minHeight: 90, textAlignVertical: 'top'}]} value={text} onChangeText={setText} placeholder="Nội dung (5–1000 ký tự)" multiline maxLength={1000} placeholderTextColor={C.ink3} />
    {note}
    <Btn label={busy ? 'Đang gửi…' : 'Gửi góp ý'} disabled={busy || text.trim().length < 5} onPress={send} />
  </Card>;
}

function ChangePassword() {
  const [cur, setCur] = useState(''), [next, setNext] = useState(''), {run, busy, note} = useSend();
  const send = async () => { if (await run(() => post('/api/auth/change-password', {current_password: cur, new_password: next}), 'Đã đổi mật khẩu.')) { setCur(''); setNext(''); } };
  return <Card>
    <T s={16} w="800">Đổi mật khẩu</T>
    <TextInput style={input} value={cur} onChangeText={setCur} placeholder="Mật khẩu hiện tại" secureTextEntry autoComplete="password" placeholderTextColor={C.ink3} />
    <TextInput style={input} value={next} onChangeText={setNext} placeholder="Mật khẩu mới (8–128 ký tự)" secureTextEntry autoComplete="new-password" placeholderTextColor={C.ink3} />
    {note}
    <Btn label={busy ? 'Đang đổi…' : 'Đổi mật khẩu'} disabled={busy || !cur || next.length < 8} onPress={send} />
  </Card>;
}

function DeleteAccount() {
  const [pw, setPw] = useState(''), {run, busy, note} = useSend();
  const doDelete = async () => { if (await run(() => post('/api/auth/delete-account', {password: pw}), 'Đã xóa tài khoản.')) { setPw(''); await loadSession(); } };
  const ask = () => Alert.alert('Xóa tài khoản?', 'Tài khoản và góp ý của bạn sẽ bị xóa, không khôi phục được.', [{text: 'Hủy', style: 'cancel'}, {text: 'Xóa', style: 'destructive', onPress: doDelete}]);
  return <Card>
    <T s={16} w="800">Xóa tài khoản</T>
    <T s={12.5} color={C.ink3}>Nhập mật khẩu để xác nhận. Việc này không hoàn tác được.</T>
    <TextInput style={input} value={pw} onChangeText={setPw} placeholder="Mật khẩu" secureTextEntry autoComplete="password" placeholderTextColor={C.ink3} />
    {note}
    <Btn label={busy ? 'Đang xóa…' : 'Xóa tài khoản'} color={C.err} disabled={busy || !pw} onPress={ask} />
  </Card>;
}
