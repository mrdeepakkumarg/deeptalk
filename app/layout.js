import "./globals.css";

export const metadata = {
  title: "DeepTalk — One interface for every AI model",
  description:
    "Bring your own API keys and chat with OpenAI, Anthropic, DeepSeek, Gemini, Mistral, Groq and OpenRouter models from a single premium interface.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans">{children}</body>
    </html>
  );
}
