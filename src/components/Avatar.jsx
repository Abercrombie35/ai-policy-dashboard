import React from 'react';
import photosData from '../data/photos.json';
import '../styles/Avatar.css';

// AIPD-609: a small round photo next to a person's name. Only public-domain or
// openly licensed photos stored with the site (src/data/photos.json); anyone
// without one gets a neutral circle with their initials. Same size and
// treatment for everyone, whatever their party.
export const photos = photosData.photos || {};

const initials = (name) => {
  const parts = name.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter((w) => /\p{L}/u.test(w));
  const first = parts[0]?.match(/\p{L}/u)?.[0] || '';
  const last = parts.length > 1 ? parts[parts.length - 1].match(/\p{L}/u)?.[0] || '' : '';
  return (first + last).toUpperCase();
};

export default function Avatar({ id, name, size = 'small' }) {
  const photo = photos[id];
  if (photo?.file) {
    return (
      <img
        className={`avatar avatar-${size}`}
        src={`${import.meta.env.BASE_URL}${photo.file}`}
        alt={name}
        title={`Photo: ${photo.credit} (${photo.license})`}
        loading="lazy"
        width={size === 'large' ? 64 : 36}
        height={size === 'large' ? 64 : 36}
      />
    );
  }
  return (
    <span className={`avatar avatar-${size} avatar-initials`} role="img" aria-label={name} title="No openly licensed photo yet">
      {initials(name)}
    </span>
  );
}

// The credits for every photo shown, as the licences require.
export function PhotoCredits({ people }) {
  const shown = people.filter((p) => photos[p.id]?.file);
  return (
    <details className="photo-credits">
      <summary>Photo credits ({shown.length} photo{shown.length === 1 ? '' : 's'})</summary>
      {shown.length === 0 ? (
        <p className="fine-print">
          No photos yet: people show their initials until an openly licensed photo is added (see the Methodology page).
        </p>
      ) : (
        <ul>
          {shown.map((p) => {
            const ph = photos[p.id];
            return (
              <li key={p.id}>
                {p.name}: {ph.credit}, <a href={ph.licenseUrl || ph.source} target="_blank" rel="noreferrer">{ph.license}</a>,{' '}
                <a href={ph.source} target="_blank" rel="noreferrer">source</a>
              </li>
            );
          })}
        </ul>
      )}
    </details>
  );
}
