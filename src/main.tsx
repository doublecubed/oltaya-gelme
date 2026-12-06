import { render } from 'preact';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/700.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import './ekran/stil.css';
import { useYol } from './ekran/yol';
import { Giris } from './ekran/Giris';
import { Oda } from './ekran/Oda';
import { TostAlani } from './ekran/ortak';

function Uygulama() {
  const yol = useYol();
  const m = yol.match(/^\/oda\/([A-Za-z0-9]{4})$/);
  return (
    <>
      {m ? <Oda key={m[1].toUpperCase()} kod={m[1].toUpperCase()} /> : <Giris />}
      <TostAlani />
    </>
  );
}

render(<Uygulama />, document.getElementById('app')!);
