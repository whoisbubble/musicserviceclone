import Link from "next/link";
import DonateButton from "../ui/DonateButton";

export default function Footer() {
  return (
    <footer className="border-t mt-16 bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          
          <DonateButton />

          {/* Юридические ссылки */}
          <div className="flex justify-center gap-4 text-sm text-gray-600 flex-wrap">
            <Link
              href="/privacy"
              className="hover:text-black transition"
            >
              Политика конфиденциальности
            </Link>

            <span>•</span>

            <Link
              href="/terms"
              className="hover:text-black transition"
            >
              Пользовательское соглашение
            </Link>
          </div>

          <p className="text-sm text-gray-600">
            Все права на музыкальные произведения принадлежат их законным
            правообладателям.
          </p>

          {/* Контакты */}
          <p className="text-xs text-gray-500">
            Для связи:{" "}
            <a
              href="mailto:timalcosh@gmail.com"
              className="underline hover:text-black"
            >
              timalcosh@gmail.com
            </a>
          </p>

          <p className="text-xs text-gray-400 pt-2">
            © BOSTONCREW.RU — для диджеев и ценителей качественного звука.
          </p>
        </div>
      </div>
    </footer>
  );
}
