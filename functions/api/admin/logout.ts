import { clearCookie, json } from '../../_lib/util';
export const onRequestPost = async () => json({ ok: true }, 200, { 'Set-Cookie': clearCookie });
