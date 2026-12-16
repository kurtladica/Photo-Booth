/* K-BOOTH backend settings.
 *
 * Project: Photo-booth (kvbthwfwpqvwiwuimmnf)
 * The anon key is public. Row Level Security in supabase/schema.sql decides
 * what it may read and write. Never put the service_role key in this file.
 */
window.KBOOTH_SUPABASE = {
  url: 'https://kvbthwfwpqvwiwuimmnf.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt2YnRod2Z3cHF2d2l3dWltbW5mIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5NDA1NzYsImV4cCI6MjExMjUxNjU3Nn0.EX7RbTO0_Fms8-Qq9ll9Goi29-Xo5tiwyKcjGZdQ0Y8',
  bucket: 'session-photos',
};

/* KakaoTalk share (optional).
 * Add the JavaScript key of your web app from https://developers.kakao.com
 * to send a rich KakaoTalk card. When this is empty, the KakaoTalk button
 * uses the phone share sheet or copies the message for you.
 */
window.KBOOTH_KAKAO = {
  javascriptKey: '',
};
