// All site copy lives here. vite.config.js renders it into index.html at
// dev/build time, so the page is fully readable (and crawlable) without JS.

export const studio = {
  name: 'Atkins Music Studios',
  street: '100 River Vista Drive',
  city: 'Buffalo',
  region: 'WV',
  postal: '25033',
  email: 'atkinsmusicstudios@gmail.com',
};

const icon = (paths) =>
  `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

export const lessons = [
  {
    id: 'piano',
    name: 'Piano',
    blurb: 'First notes to show-choir accompaniment, with room for improvisation and chord work.',
    icon: icon('<rect x="4" y="8" width="24" height="16" rx="2"/><path d="M9.5 8v16M15 8v16M20.5 8v16"/><path d="M7.5 8v9M12.5 8v9M18 8v9M23.5 8v9" stroke-width="3"/>'),
  },
  {
    id: 'guitar',
    name: 'Guitar, Bass & Fiddle',
    blurb: 'Classical, fingerstyle, electric, bass and fiddle, plus mixing-board and recording basics.',
    icon: icon('<path d="M20 12l7-7M24.5 4.5l3 3"/><path d="M18.5 13.5c-1.6-1.6-4.4-1.3-5.6.6-.6 1-.6 2.2-1.7 2.8-1.5.9-4.4.4-5.9 2.5-1.8 2.6-.6 6 1.6 7.6 2.3 1.7 5.6 1.4 7-1 .9-1.6.5-3.4 1.6-4.4.9-.8 2.4-.8 3.5-1.6 2-1.4 2.4-4.6 1.5-6.5z"/><circle cx="12.5" cy="19.5" r="1.6"/>'),
  },
  {
    id: 'drums',
    name: 'Drum Set & Percussion',
    blurb: 'Drum set, marching battery, concert percussion, beatboxing and All-State audition prep.',
    icon: icon('<ellipse cx="16" cy="17" rx="10" ry="3.5"/><path d="M6 17v6c0 1.9 4.5 3.5 10 3.5s10-1.6 10-3.5v-6"/><path d="M9 4l6 11M23 4l-6 11"/>'),
  },
  {
    id: 'voice',
    name: 'Voice',
    blurb: 'Choir, musical theatre, gospel and solo voice, from honor-choir auditions to the recital stage.',
    icon: icon('<rect x="12" y="4" width="8" height="14" rx="4"/><path d="M8 14a8 8 0 0 0 16 0M16 22v6M11 28h10"/>'),
  },
  {
    id: 'woodwinds',
    name: 'Woodwinds',
    blurb: 'Saxophone, flute and more, with audition prep for honor bands and college programs.',
    icon: icon('<path d="M12 4h4v13a5 5 0 0 0 10 0v-2"/><path d="M26 15l2.5-2.5"/><circle cx="14" cy="9" r=".8"/><circle cx="14" cy="13" r=".8"/><circle cx="16.5" cy="20" r=".8"/>'),
  },
  {
    id: 'brass',
    name: 'Brass',
    blurb: 'Trumpet, trombone and tuba with players who have spent decades on stage.',
    icon: icon('<path d="M3 16h17l7-6v12l-7-6"/><path d="M8 16v-4h8v4M10 12V9M12.5 12V9M15 12V9"/>'),
  },
  {
    id: 'drum-major',
    name: 'Drum Major',
    blurb: 'Try-out prep, full conducting routines and off-podium leadership. Home of the annual Drum Major Clinics.',
    icon: icon('<circle cx="10" cy="8" r="3.5"/><path d="M12.5 10.5L26 24M24 26l4-4"/><path d="M4 26c3-2 6-2 9 0"/>'),
  },
  {
    id: 'early',
    name: 'Early Elementary',
    blurb: 'Pre-school and early elementary music sessions for the youngest players, private or in groups.',
    icon: icon('<path d="M13 22V7l12-3v15"/><circle cx="10" cy="22" r="3"/><circle cx="22" cy="19" r="3"/><path d="M5 6l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" stroke-width="1.2"/>'),
  },
];

const label = Object.fromEntries(lessons.map((l) => [l.id, l.name]));
label.guitar = 'Guitar';
label.drums = 'Percussion';
label.early = 'Early Elem.';

export const faculty = [
  {
    name: 'Jamie Atkins',
    role: 'Founder',
    teaches: ['piano', 'voice', 'brass', 'drum-major'],
    bio: 'B.A. in Music Education from Glenville State College and a J.D. from the West Virginia School of Law. A trombonist, pianist, vocalist and conductor who served on faculty at West Virginia State University, and has trained dozens of drum majors over the last 20 years.',
  },
  {
    name: 'Mark Hopkins',
    teaches: ['guitar'],
    bio: 'Has taught guitar to around 1,200 students over 41 years and built guitar programs at Martinsburg and Buffalo High Schools. Putnam County Teacher of the Year, and a recording engineer who teaches mixing and digital recording.',
  },
  {
    name: 'Jason Skanes',
    teaches: ['voice'],
    bio: 'Marshall University music education graduate with a vocal performance emphasis and a master’s from Wheeling University. Twenty years as a music educator and Putnam County’s Elementary All-County Chorus Coordinator since 2008.',
  },
  {
    name: 'Zoie Hill',
    teaches: ['woodwinds', 'drum-major', 'early'],
    bio: 'K–12 music teacher and band and choir director at Teays Valley Christian School, with a music education degree from West Virginia State University. A former studio member who now leads drum major prep and early elementary sessions.',
  },
  {
    name: 'Marla Hopkins',
    teaches: ['piano', 'voice', 'woodwinds'],
    bio: 'Vocal, piano and flute training at every level, with six years of experience working with musicians ages 5 to 30. Loves helping students find their own voice.',
  },
  {
    name: 'AJ Zabel',
    teaches: ['brass'],
    bio: 'Morehead State graduate who studied with trumpet teacher Greg Wing. More than ten years playing professionally on tours, in theme parks, churches and bands across the Midwest and South.',
  },
  {
    name: 'Rich Burgroff',
    teaches: ['brass'],
    bio: 'Player, instructor, collaborator and technician of all things tuba, with more than 35 years playing and working on the instrument across West Virginia.',
  },
  {
    name: 'Jordan Phillips',
    teaches: ['guitar'],
    bio: 'Charleston guitarist who has performed with the Charleston Light Opera Guild and the Marshall University Guitar Ensemble. Teaches classical and electric styles.',
  },
  {
    name: 'Karen Atkins',
    teaches: ['guitar'],
    bio: 'Vocalist and instrumentalist on guitar, bass guitar and fiddle, and praise and worship leader at Trinity Fellowship in St. Albans for over 25 years.',
  },
  {
    name: 'Jordan Morris',
    teaches: ['woodwinds'],
    bio: 'Marshall music education major with a saxophone emphasis. His students have made WV All-State Band three years running and been accepted into Shenandoah Conservatory honor bands.',
  },
  {
    name: 'Nick Greenlee',
    teaches: ['drums'],
    bio: 'Marshall music education major with a percussion emphasis and alum of Hurricane High’s award-winning drumline. Teaches all percussion, drum set and All-State audition prep.',
  },
  {
    name: 'Evan Atkins',
    teaches: ['drums'],
    bio: 'Drum set, marching percussion and beatboxing. Four-year drummer for Winfield’s Green Machine show band and center snare, with multiple best-soloist awards.',
  },
  {
    name: 'Nathan Williams',
    teaches: ['drums'],
    bio: 'Drum set, battery and concert percussion. Former Winfield drumline center snare and section leader, and a several-time Putnam County all-county band selection.',
  },
  {
    name: 'JD James',
    teaches: ['voice'],
    bio: 'Marshall University music education student and multi-instrumentalist. Sings with the Chamber Choir and VONE: Voices of the New Era, and played tenor sax in the Marching Thunder.',
  },
  {
    name: 'John Moccio',
    teaches: ['piano'],
    bio: 'Has played piano for over a decade and accordion for several years. A former band and show-band soloist who loves improvisation, chord progressions and arranging.',
  },
  {
    name: 'Maddie O’Neal',
    teaches: ['brass'],
    bio: 'Award-winning trumpet player and vocalist.',
  },
  {
    name: 'Mason Dailey',
    teaches: ['piano'],
    bio: 'Honor student at Winfield High School who teaches beginning piano. Pianist for the show choir band and the marching band.',
  },
];

export const students = [
  {
    name: 'Zoie Hill',
    tag: 'Scholarship',
    text: 'Accepted a scholarship to West Virginia State University to study Music Education. She now teaches at the studio.',
  },
  {
    name: 'Dillon Johnson',
    tag: 'All-State',
    text: 'After a year of saxophone with Austin Campbell, Dillon made West Virginia All-State band on baritone sax, then was chosen as Winfield High School’s drum major.',
  },
  {
    name: 'Mitchell Proper & Jensine Atkins',
    tag: 'Best Soloist',
    text: 'Both named “Best Soloist” in their class at the 2023 Nitro Showcats Classic.',
  },
  {
    name: 'Reagan Kuhl',
    tag: 'Honor Choir',
    text: 'Three years of voice lessons have taken Reagan into honor choirs and to a solo in her school’s Christmas production.',
  },
  {
    name: 'Jordan Browning',
    tag: 'Solo',
    text: 'A voice student in the Hurricane Middle chorus program who earned a solo. Currently working on “Don’t Cry for Me, Argentina.”',
  },
  {
    name: 'Olivia Poole',
    tag: 'Recital',
    text: 'Getting into the recital spirit early with “Control” by Zoe Wees.',
  },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const initials = (name) =>
  name
    .replace(/[^A-Za-z\s&]/g, '')
    .split(/\s+/)
    .filter((w) => w && w !== '&')
    .map((w) => w[0])
    .filter((_, i, a) => i === 0 || i === a.length - 1)
    .join('');
const hue = (name) => [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

export function renderLessons() {
  return lessons
    .map((l, i) => {
      const who = faculty.filter((f) => f.teaches.includes(l.id)).map((f) => f.name.split(' ')[0]);
      return `<li>
  <a class="lesson" href="#faculty" data-filter="${l.id}">
    <span class="lesson__num">${String(i + 1).padStart(2, '0')}</span>
    <span class="lesson__icon">${l.icon}</span>
    <h3 class="lesson__name">${esc(l.name)}</h3>
    <p class="lesson__blurb">${esc(l.blurb)}</p>
    <span class="lesson__who">With ${esc(who.join(', '))} <span aria-hidden="true">→</span></span>
  </a>
</li>`;
    })
    .join('\n');
}

export function renderFilters() {
  const chips = [['all', 'Everyone'], ...lessons.map((l) => [l.id, label[l.id]])];
  return chips
    .map(
      ([id, text], i) =>
        `<button type="button" class="chip" data-filter="${id}" aria-pressed="${i === 0}">${esc(text)}</button>`
    )
    .join('');
}

export function renderFaculty() {
  return faculty
    .map(
      (f, i) => `<li class="person" data-teaches="${f.teaches.join(' ')}" style="--h:${hue(f.name)}; view-transition-name: person-${i}">
  <div class="person__avatar" aria-hidden="true">${initials(f.name)}</div>
  <div class="person__body">
    <h3 class="person__name">${esc(f.name)}${f.role ? ` <span class="person__role">${esc(f.role)}</span>` : ''}</h3>
    <p class="person__tags">${f.teaches.map((t) => `<span>${esc(label[t])}</span>`).join('')}</p>
    <p class="person__bio">${esc(f.bio)}</p>
  </div>
</li>`
    )
    .join('\n');
}

export function renderStudents() {
  return students
    .map(
      (s) => `<li class="win" style="--h:${hue(s.name)}">
  <span class="win__tag">${esc(s.tag)}</span>
  <h3 class="win__name">${esc(s.name)}</h3>
  <p class="win__text">${esc(s.text)}</p>
</li>`
    )
    .join('\n');
}

export function renderInstrumentOptions() {
  return ['Not sure yet', ...lessons.map((l) => l.name)]
    .map((n) => `<option>${esc(n)}</option>`)
    .join('');
}

export function renderSchema() {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'MusicSchool',
    name: studio.name,
    email: studio.email,
    priceRange: '$30–$40',
    address: {
      '@type': 'PostalAddress',
      streetAddress: studio.street,
      addressLocality: studio.city,
      addressRegion: studio.region,
      postalCode: studio.postal,
      addressCountry: 'US',
    },
  });
}
