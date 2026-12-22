import "./globals.css";
import './admin.css';
export const metadata = { title: "MangaTool · Quản trị", description: "Quản lý nội dung và hoạt động ứng dụng MangaTool.", robots: { index: false, follow: false } };
export default function RootLayout({ children }) {
  return <html lang="vi"><body>{children}</body></html>;
}
