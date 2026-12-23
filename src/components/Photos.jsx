// Put your own licensed photos in public/images. A missing photo is simply hidden.
const PHOTOS = [['scan.jpg', 'Scan in seconds'], ['secure.jpg', 'Keep records protected'], ['verify.jpg', 'Check before you share']];

export default function Photos() {
  return (
    <div className="container photos">
      {PHOTOS.map(([file, caption]) => (
        <figure key={file}>
          <img src={`/images/${file}`} alt={caption} loading="lazy" onError={(e) => { e.target.closest('figure').hidden = true; }} />
          <figcaption>{caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}
