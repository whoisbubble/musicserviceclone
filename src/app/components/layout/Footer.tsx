import DonateButton from '../ui/DonateButton';

export default function Footer() {
  return (
    <footer className="border-t mt-16 bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <DonateButton />
          
          <p className="text-sm text-gray-600">
            {/* Данный сайт является неофициальным клиентом к открытому API muzvizor.com.  */}
            Все права на музыкальные произведения принадлежат их законным правообладателям.
            {/* Все данные взяты из открытых источников. */}
          </p>
          
          {/* <p className="text-xs text-gray-400">
            Мы не храним MP3 файлы на своих серверах. Все ссылки генерируются автоматически 
            через публичное API и законно ведут непосредственно в облачное хранилище правообладателя. 
            Если вы являетесь представителем muzvizor.com и считаете, что данный сервис нарушает 
            ваши права — свяжитесь с нами, и мы незамедлительно примем меры.
          </p> */}
          
          <p className="text-xs text-gray-400 pt-4">
            © BOSTONCREW.RU — для диджеев и ценителей качественного звука.
          </p>
        </div>
      </div>
    </footer>
  );
}