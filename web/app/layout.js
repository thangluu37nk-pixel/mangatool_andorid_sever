import Link from "next/link";
import "./globals.css";
import AccountRuntime from "./ui/account-runtime.js";
export const metadata = { title: "MangaTool · Một chương mới", description: "Khám phá truyện tranh, tiểu thuyết và truyện chat." };
export default function RootLayout({ children }) {
  return <html lang="vi"><body><header className="top"><Link href="/" className="brand">manga<span>tool</span><span className="brand-dot">●</span></Link><Link className="library-link" href="/?tab=profile">Tủ sách ↗</Link></header><main><AccountRuntime />{children}</main><footer>MangaTool · Những thế giới từ trang sách</footer></body></html>;
}
