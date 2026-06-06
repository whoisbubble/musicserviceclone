import { syncPlaylistsInBackground } from './src/app/lib/playlistDb';

console.log('Testing sync background function...');
syncPlaylistsInBackground().then(() => {
  console.log('Done!');
});
