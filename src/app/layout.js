import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import GlobalToaster from "@/components/common/GlobalToaster";
import AskGreenBasket from "@/components/assistant/AskGreenBasket";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: {
    default: "GreenBasket — Smart Grocery Marketplace & Delivery",
    template: "%s | GreenBasket",
  },
  description:
    "Shop fresh groceries from trusted local stores, track every order in real time, and plan smarter meals with GreenBasket.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <CartProvider>
          <WishlistProvider>
            <Navbar />
            <main>{children}</main>
            <Footer />
            <GlobalToaster />
            <AskGreenBasket />
          </WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
}
