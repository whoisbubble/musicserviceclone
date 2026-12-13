import Link from 'next/link';
export default function Footer() {
  return (
    <footer className="footer">
      <span>Boston Crew. Для тех, кто чувствует музыку.</span>
      <div>
        <Link href="/privacy">Конфиденциальность</Link>
        <Link href="/terms">Условия</Link>
      </div>
    </footer>
  );
}
