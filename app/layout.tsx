import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const body = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-atkinson" });

export const metadata: Metadata = {
	title: "Check-in desk | KiwiHacks",
	description: "Find attendees and check them in at the KiwiHacks door.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
	return (
		<html lang="en-NZ" className={`${display.variable} ${body.variable} h-full antialiased`}>
			<body className="min-h-full flex flex-col">{children}</body>
		</html>
	);
}
