import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RAGShuttle 羽智 RAG｜羽毛球 AI 知识台",
  description:
    "专注羽毛球规则、技术、装备与赛事的 AI 知识台。先检索知识库，再组织回答，并展示每次实际检索到的来源。",
  icons: {
    icon: "/favicon.svg",
    apple: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
