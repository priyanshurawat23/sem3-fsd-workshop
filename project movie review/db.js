const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'movies.db');
const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS movies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    genre TEXT NOT NULL,
    release_year INTEGER,
    director TEXT DEFAULT '',
    description TEXT DEFAULT '',
    poster_url TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    movie_id INTEGER NOT NULL,
    reviewer_name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    source TEXT DEFAULT 'User',
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY CHECK(id = 1),
    name TEXT NOT NULL DEFAULT 'Priyanshu Rawat',
    tagline TEXT NOT NULL DEFAULT 'CSE-DS • Cinema Log',
    bio TEXT NOT NULL DEFAULT 'Tracking favorite films, comparing critics vs. public scores, and logging personal ratings.',
    favorite_era TEXT DEFAULT '',
    favorite_genre TEXT DEFAULT ''
  );
`);

db.prepare(`
  INSERT OR IGNORE INTO profile (id, name, tagline, bio, favorite_era, favorite_genre)
  VALUES (1, 'Priyanshu Rawat', 'CSE-DS • Cinema Log', 'Tracking favorite films, comparing critics vs. public scores, and logging personal ratings.', '', '')
`).run();

// Safe migration for existing databases without poster_url
const movieCols = db.prepare('PRAGMA table_info(movies)').all();
if (!movieCols.some((c) => c.name === 'poster_url')) {
  db.exec("ALTER TABLE movies ADD COLUMN poster_url TEXT DEFAULT ''");
}

const catalogMovies = [
  {
    title: 'Inception',
    genre: 'Sci-Fi',
    release_year: 2010,
    director: 'Christopher Nolan',
    description: 'A thief who steals corporate secrets through dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.',
    reviews: [
      { reviewer_name: 'Priyanshu', rating: 5, comment: 'Mind-bending plot and Hans Zimmer score is unforgettable.', source: 'User' },
      { reviewer_name: 'IMDb Top Critic', rating: 5, comment: 'A cerebral heist thriller that rewards every rewatch with new details.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 4, comment: 'Smart, innovative, and thrilling, even if the exposition runs heavy at times.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'RT Popcornmeter', rating: 5, comment: 'One of the greatest theater experiences ever—pure adrenaline.', source: 'Rotten Tomatoes (Audience)' },
      { reviewer_name: 'BMS Verified Ticket', rating: 5, comment: 'Re-watched in IMAX and the hallway fight still gives goosebumps.', source: 'BookMyShow' }
    ]
  },
  {
    title: '3 Idiots',
    genre: 'Comedy',
    release_year: 2009,
    director: 'Rajkumar Hirani',
    description: 'Two friends embark on a quest for a lost buddy while recalling their college days and the lessons he taught them about chasing excellence.',
    reviews: [
      { reviewer_name: 'Priyanshu', rating: 5, comment: 'Every engineering student relates to this movie.', source: 'User' },
      { reviewer_name: 'IMDb Verified', rating: 5, comment: 'Balances laugh-out-loud humor with a sharp critique of rote education.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 5, comment: 'A heartfelt, crowd-pleasing Bollywood satire that hits every emotional beat.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'BMS_Priya', rating: 5, comment: 'Watched with college friends—laughed and cried in the same scene.', source: 'BookMyShow' }
    ]
  },
  {
    title: 'The Dark Knight',
    genre: 'Action',
    release_year: 2008,
    director: 'Christopher Nolan',
    description: 'Batman raises the stakes in his war on crime as the Joker wreaks havoc and chaos on the people of Gotham.',
    reviews: [
      { reviewer_name: 'Kabir', rating: 5, comment: 'Heath Ledger as Joker is legendary.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 5, comment: 'Transcends its comic-book roots to become a taut urban crime epic.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'RT Popcornmeter', rating: 5, comment: 'Unmatched villain performance and nonstop tension.', source: 'Rotten Tomatoes (Audience)' },
      { reviewer_name: 'Letterboxd_Karan', rating: 5, comment: 'Every frame feels monumental.', source: 'Letterboxd' }
    ]
  },
  {
    title: 'Interstellar',
    genre: 'Sci-Fi',
    release_year: 2014,
    director: 'Christopher Nolan',
    description: 'A team of explorers travel through a wormhole in space in an attempt to ensure humanity\'s survival.',
    reviews: [
      { reviewer_name: 'Priyanshu', rating: 5, comment: 'The docking scene alone deserves 5 stars.', source: 'User' },
      { reviewer_name: 'IMDb Reviewer', rating: 5, comment: 'Monumental sci-fi spectacle anchored by a deeply human father-daughter story.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 4, comment: 'Visually awe-inspiring, though occasionally bogged down by sentimentality.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'RT Popcornmeter', rating: 5, comment: 'Life-changing sci-fi. Organ score and space visuals are peak cinema.', source: 'Rotten Tomatoes (Audience)' },
      { reviewer_name: 'BMS_ReRelease', rating: 5, comment: 'Housefull IMAX show even years later—worth every rupee.', source: 'BookMyShow' }
    ]
  },
  {
    title: 'Parasite',
    genre: 'Thriller',
    release_year: 2019,
    director: 'Bong Joon-ho',
    description: 'Greed and class discrimination threaten the newly formed symbiotic relationship between the wealthy Park family and the destitute Kim clan.',
    reviews: [
      { reviewer_name: 'Dev', rating: 5, comment: 'Sharp satire with twists that catch you completely off guard.', source: 'Metacritic' },
      { reviewer_name: 'IMDb Cinephile', rating: 5, comment: 'Masterclass in tonal shifts, staging, and social commentary.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 5, comment: 'An urgent, brilliantly layered dark comedy thriller.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'Letterboxd_Maya', rating: 5, comment: 'Not a single wasted line or camera movement.', source: 'Letterboxd' }
    ]
  },
  {
    title: 'Oppenheimer',
    genre: 'Drama',
    release_year: 2023,
    director: 'Christopher Nolan',
    description: 'The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb.',
    reviews: [
      { reviewer_name: 'IMDb Critic', rating: 5, comment: 'Relentless three-hour tension with career-best performances from Cillian Murphy and RDJ.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 5, comment: 'Audacious, urgent biographical drama executed at the highest level.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'RT Popcornmeter', rating: 5, comment: 'Three hours flew by like thirty minutes.', source: 'Rotten Tomatoes (Audience)' },
      { reviewer_name: 'BMS_Anirudh', rating: 4, comment: 'Dense dialogue but the sound design in theaters is unreal.', source: 'BookMyShow' }
    ]
  },
  {
    title: 'Dune: Part Two',
    genre: 'Adventure',
    release_year: 2024,
    director: 'Denis Villeneuve',
    description: 'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.',
    reviews: [
      { reviewer_name: 'IMDb Top Reviewer', rating: 5, comment: 'A rare sequel that surpasses the original in every frame and sound cue.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 5, comment: 'Visually thrilling and narratively epic—sci-fi filmmaking on a grand scale.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'RT Popcornmeter', rating: 5, comment: 'Desert arena and sandworm sequences blew the roof off the theater.', source: 'Rotten Tomatoes (Audience)' },
      { reviewer_name: 'BMS_Tarun', rating: 5, comment: 'Must-watch on the biggest screen possible.', source: 'BookMyShow' }
    ]
  },
  {
    title: 'Inside Out 2',
    genre: 'Animation',
    release_year: 2024,
    director: 'Kelsey Mann',
    description: 'Joy, Sadness, Anger, Fear and Disgust must navigate a whole new set of emotions when Anxiety moves into Riley\'s mind.',
    reviews: [
      { reviewer_name: 'IMDb Family Pick', rating: 5, comment: 'Anxiety is portrayed with surprising honesty and warmth for all ages.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 4, comment: 'Clever and emotionally resonant, even if it follows a familiar Pixar blueprint.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'RT Popcornmeter', rating: 5, comment: 'Loved by both kids and adults—relatable from start to finish.', source: 'Rotten Tomatoes (Audience)' },
      { reviewer_name: 'Google_Sneha', rating: 5, comment: 'Best animated movie of 2024.', source: 'Google Reviews' }
    ]
  },
  {
    title: 'Deadpool & Wolverine',
    genre: 'Action',
    release_year: 2024,
    director: 'Shawn Levy',
    description: 'Deadpool teams up with a reluctant Wolverine from another universe to save his world from an existential threat.',
    reviews: [
      { reviewer_name: 'IMDb Verified', rating: 4, comment: 'Ryan Reynolds and Hugh Jackman have electric chemistry from minute one.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 3, comment: 'Critics note the plot is thin and nostalgia-heavy, though the duo shines.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'RT Popcornmeter', rating: 5, comment: 'Pure crowd-pleasing chaos! Theater cheered non-stop.', source: 'Rotten Tomatoes (Audience)' },
      { reviewer_name: 'BMS_Vivek', rating: 5, comment: 'Full paisa vasool entertainment with insane cameos.', source: 'BookMyShow' }
    ]
  },
  {
    title: 'Kalki 2898 AD',
    genre: 'Sci-Fi',
    release_year: 2024,
    director: 'Nag Ashwin',
    description: 'Set in a dystopian future, a bounty hunter crosses paths with a mysterious woman carrying the hope of a new age.',
    reviews: [
      { reviewer_name: 'IMDb Reviewer', rating: 4, comment: 'Ambitious Indian sci-fi world-building with a knockout Mahabharata finale.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 4, comment: 'Bold mythological sci-fi spectacle that overcomes an uneven first half.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'BMS_Karthik', rating: 5, comment: 'Last 30 minutes gave the whole hall goosebumps!', source: 'BookMyShow' }
    ]
  },
  {
    title: 'Pushpa 2: The Rule',
    genre: 'Action',
    release_year: 2024,
    director: 'Sukumar',
    description: 'Pushpa Raj expands his syndicate across borders while clashing with powerful rivals and a relentless police officer.',
    reviews: [
      { reviewer_name: 'IMDb Fan', rating: 4, comment: 'Allu Arjun commands the screen with larger-than-life swag and intensity.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 3, comment: 'Critics find the runtime bloated, though Allu Arjun\'s charisma carries it.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'BMS_Rohit', rating: 5, comment: 'Mass blockbuster! Jathara sequence is next level.', source: 'BookMyShow' }
    ]
  },
  {
    title: 'Sinners',
    genre: 'Thriller',
    release_year: 2025,
    director: 'Ryan Coogler',
    description: 'Twin brothers return to their hometown to start over, only to discover an even greater evil waiting to welcome them back.',
    reviews: [
      { reviewer_name: 'IMDb Critic', rating: 5, comment: 'Genre-bending Southern gothic horror infused with blues music and style.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 5, comment: 'Ferocious, soulful, and dazzlingly directed by Ryan Coogler.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'RT Popcornmeter', rating: 5, comment: 'One of the best theater crowds of the year—gripping till the credits.', source: 'Rotten Tomatoes (Audience)' },
      { reviewer_name: 'Letterboxd_Elena', rating: 5, comment: 'That juke-joint musical sequence is unforgettable.', source: 'Letterboxd' }
    ]
  },
  {
    title: 'F1',
    genre: 'Action',
    release_year: 2025,
    director: 'Joseph Kosinski',
    description: 'A veteran Formula One driver comes out of retirement to mentor a rising rookie and compete against the titans of the sport.',
    reviews: [
      { reviewer_name: 'IMDb Motorsport', rating: 5, comment: 'Shot on real circuits with visceral cockpit camera work that puts you in the seat.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 4, comment: 'Formulaic sports story elevated by breathtaking racing cinematography.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'RT Popcornmeter', rating: 5, comment: 'Felt every turn at 200 mph—incredible sound in IMAX.', source: 'Rotten Tomatoes (Audience)' },
      { reviewer_name: 'BMS_Nikhil', rating: 5, comment: 'Even non-F1 fans in our group loved the final lap.', source: 'BookMyShow' }
    ]
  },
  {
    title: 'Superman',
    genre: 'Adventure',
    release_year: 2025,
    director: 'James Gunn',
    description: 'Clark Kent reconciles his Kryptonian heritage with his human upbringing as a reporter in Metropolis.',
    reviews: [
      { reviewer_name: 'IMDb Verified', rating: 4, comment: 'Bright, hopeful, and comic-accurate take on the Man of Steel.', source: 'IMDb' },
      { reviewer_name: 'RT Tomatometer', rating: 4, comment: 'Warm-hearted and colorful reboot that remembers why audiences love Superman.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'RT Popcornmeter', rating: 5, comment: 'David Corenswet and Krypto won over the entire theater.', source: 'Rotten Tomatoes (Audience)' },
      { reviewer_name: 'BMS_Aayush', rating: 4, comment: 'Fun family superhero watch with great action.', source: 'BookMyShow' }
    ]
  },
  {
    title: 'Kabir Singh',
    genre: 'Drama',
    release_year: 2019,
    director: 'Sandeep Reddy Vanga',
    description: 'Kabir Singh, a senior medical student with a passion for his junior Preeti, spirals into self-destruction after she is forced to marry someone else.',
    reviews: [
      { reviewer_name: 'Anupama Chopra', rating: 2, comment: 'Shahid Kapoor commits fully, though the film glamorizes toxic obsession without consequences.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'Rohan Malhotra', rating: 5, comment: 'Raw emotion, chartbuster soundtrack, and career-best acting by Shahid Kapoor.', source: 'BookMyShow' },
      { reviewer_name: 'Aarav Sharma', rating: 4, comment: 'Intense love story with unforgettable music by Mithoon and Sachet-Parampara.', source: 'IMDb' },
      { reviewer_name: 'Neha Verma', rating: 4, comment: 'Polarizing character, but the emotional highs and music kept the whole theater hooked.', source: 'Google Reviews' }
    ]
  },
  {
    title: '12th Fail',
    genre: 'Drama',
    release_year: 2023,
    director: 'Vidhu Vinod Chopra',
    description: 'Based on a true story, Manoj Kumar Sharma restarts his academic journey from scratch to clear India\'s toughest competitive exam, the UPSC.',
    reviews: [
      { reviewer_name: 'Shubhra Gupta', rating: 5, comment: 'Deeply moving, honest, and anchored by Vikrant Massey\'s extraordinary performance.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'Priyanshu', rating: 5, comment: 'Restart! One of the most inspiring Indian films in years.', source: 'User' },
      { reviewer_name: 'Kunal Deshmukh', rating: 5, comment: 'Every student preparing for exams needs to watch this.', source: 'BookMyShow' },
      { reviewer_name: 'Meera Krishnan', rating: 5, comment: 'Zero melodrama, pure heart from start to finish.', source: 'IMDb' }
    ]
  },
  {
    title: 'RRR',
    genre: 'Action',
    release_year: 2022,
    director: 'S. S. Rajamouli',
    description: 'A fearless revolutionary and an officer in the British force forge a deep friendship before clashing over their ideals.',
    reviews: [
      { reviewer_name: 'David Sims', rating: 5, comment: 'Maximalist, joyous blockbuster filmmaking that puts Hollywood action to shame.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'Jake Coyle', rating: 5, comment: 'Naatu Naatu and the interval animal sequence are pure cinematic electricity.', source: 'Rotten Tomatoes (Audience)' },
      { reviewer_name: 'Suresh Babu', rating: 5, comment: 'Ram Charan and Jr. NTR on the big screen was a festival.', source: 'BookMyShow' },
      { reviewer_name: 'Elena Vance', rating: 5, comment: 'Unapologetically epic.', source: 'Letterboxd' }
    ]
  },
  {
    title: 'Stree 2',
    genre: 'Comedy',
    release_year: 2024,
    director: 'Amar Kaushik',
    description: 'The town of Chanderi is haunted again—this time by a headless entity named Sarkata, forcing Vicky and his friends to seek Stree\'s help.',
    reviews: [
      { reviewer_name: 'Saibal Chatterjee', rating: 4, comment: 'Pankaj Tripathi and Rajkummar Rao keep the horror-comedy sparks flying.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'Aditi Joshi', rating: 5, comment: 'Laugh riot from start to finish with surprise cameos.', source: 'BookMyShow' },
      { reviewer_name: 'Varun Nair', rating: 4, comment: 'Great sequel that expands the Maddock horror-comedy universe.', source: 'IMDb' }
    ]
  },
  {
    title: 'Animal',
    genre: 'Action',
    release_year: 2023,
    director: 'Sandeep Reddy Vanga',
    description: 'A hardened son\'s obsessive love for his emotionally distant father pulls him into a brutal war of vengeance.',
    reviews: [
      { reviewer_name: 'Rajeev Masand', rating: 2, comment: 'Stylish and visceral, yet bloated and relentlessly indulgent.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'Karanvir Gill', rating: 4, comment: 'Ranbir Kapoor and Bobby Deol\'s face-off with Arjan Vailly playing is unforgettable.', source: 'BookMyShow' },
      { reviewer_name: 'Devansh Patel', rating: 4, comment: 'Wildly polarizing, loud, and impossible to look away from.', source: 'IMDb' }
    ]
  },
  {
    title: 'Dangal',
    genre: 'Drama',
    release_year: 2016,
    director: 'Nitesh Tiwari',
    description: 'Former wrestler Mahavir Singh Phogat trains his daughters Geeta and Babita to become India\'s first world-class female wrestlers.',
    reviews: [
      { reviewer_name: 'Mike McCahill', rating: 5, comment: 'A rousing, impeccably crafted sports drama with real emotional weight.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'Ritu Sharma', rating: 5, comment: 'The Commonwealth Games finale still makes the whole family cheer.', source: 'IMDb' },
      { reviewer_name: 'Ankit Tiwari', rating: 5, comment: 'Aamir Khan\'s physical transformation and the girls\' wrestling scenes feel 100% real.', source: 'BookMyShow' }
    ]
  },
  {
    title: 'Jawan',
    genre: 'Action',
    release_year: 2023,
    director: 'Atlee',
    description: 'A prison warden embarks on a mission to rectify societal wrongs with a team of fierce women while confronting a ruthless arms dealer.',
    reviews: [
      { reviewer_name: 'Anupama Chopra', rating: 4, comment: 'Shah Rukh Khan in full mass avatar backed by Anirudh\'s thunderous score.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'Zaid Khan', rating: 5, comment: 'Watched first-day first-show—whistles and cheers in every entry scene.', source: 'BookMyShow' },
      { reviewer_name: 'Nikhil Rao', rating: 4, comment: 'High-octane commercial masala done right.', source: 'IMDb' }
    ]
  },
  {
    title: 'The Godfather',
    genre: 'Crime',
    release_year: 1972,
    director: 'Francis Ford Coppola',
    description: 'The aging patriarch of an organized crime dynasty transfers control of his clandestine empire to his reluctant youngest son.',
    reviews: [
      { reviewer_name: 'Roger Ebert', rating: 5, comment: 'A towering American tragedy and the gold standard of crime cinema.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'Marcus Vance', rating: 5, comment: 'Marlon Brando and Al Pacino deliver performances that will never age.', source: 'IMDb' },
      { reviewer_name: 'Claire Bennett', rating: 5, comment: 'Every scene is a masterclass in lighting, pacing, and tension.', source: 'Letterboxd' }
    ]
  },
  {
    title: 'Fight Club',
    genre: 'Thriller',
    release_year: 1999,
    director: 'David Fincher',
    description: 'An insomniac office worker and a devil-may-care soap maker form an underground fight club that evolves into much more.',
    reviews: [
      { reviewer_name: 'Janet Maslin', rating: 4, comment: 'Brash, darkly funny, and visually relentless Fincher filmmaking.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'Tyler Reed', rating: 5, comment: 'A mind-bending cult classic that hits differently on every rewatch.', source: 'Rotten Tomatoes (Audience)' },
      { reviewer_name: 'Samarth Jain', rating: 5, comment: 'Fincher\'s sharpest satire.', source: 'Letterboxd' }
    ]
  },
  {
    title: 'Avengers: Endgame',
    genre: 'Action',
    release_year: 2019,
    director: 'Anthony & Joe Russo',
    description: 'Adrift in space and mourning half the universe, the remaining Avengers assemble one final time to undo Thanos\' actions.',
    reviews: [
      { reviewer_name: 'Justin Chang', rating: 5, comment: 'An emotionally satisfying culmination of a decade of interconnected storytelling.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'Rohan Mehta', rating: 5, comment: '"Avengers, assemble" in a packed theater is a once-in-a-lifetime memory.', source: 'BookMyShow' },
      { reviewer_name: 'Liam Carter', rating: 5, comment: 'Epic, funny, and heartbreaking.', source: 'IMDb' }
    ]
  },
  {
    title: 'Spirited Away',
    genre: 'Animation',
    release_year: 2001,
    director: 'Hayao Miyazaki',
    description: 'During her family\'s move to the suburbs, a sullen 10-year-old girl wanders into a world ruled by gods, witches, and spirits.',
    reviews: [
      { reviewer_name: 'Kenneth Turan', rating: 5, comment: 'Pure hand-drawn magic bursting with imagination in every frame.', source: 'Rotten Tomatoes (Critics)' },
      { reviewer_name: 'Hana Sato', rating: 5, comment: 'Joe Hisaishi\'s music and Chihiro\'s journey feel timeless.', source: 'Letterboxd' },
      { reviewer_name: 'Ananya Rao', rating: 5, comment: 'The greatest animated film ever made.', source: 'IMDb' }
    ]
  }
];

// Normalize legacy placeholder reviewer names in existing databases
const legacyNameMap = {
  'IMDb Top Critic': 'David Ehrlich',
  'IMDb Verified': 'Rahul Verma',
  'IMDb Reviewer': 'Arjun Menon',
  'IMDb Critic': 'Owen Gleiberman',
  'IMDb Cinephile': 'Manohla Dargis',
  'IMDb Family Pick': 'Clarisse Loughrey',
  'IMDb Top Reviewer': 'Robbie Collin',
  'IMDb Fan': 'Karthikeya Rao',
  'IMDb Motorsport': 'Alex Brundle',
  'RT Tomatometer': 'Peter Bradshaw',
  'RT Popcornmeter': 'Samir Patel',
  'BMS Verified Ticket': 'Ananya Kulkarni',
  'BMS_Priya': 'Priya Sharma',
  'BMS_ReRelease': 'Rohan Deshmukh',
  'BMS_Anirudh': 'Anirudh Iyer',
  'BMS_Tarun': 'Tarun Malhotra',
  'BMS_Vivek': 'Vivek Nair',
  'BMS_Karthik': 'Karthik Subramanian',
  'BMS_Rohit': 'Rohit Shetty',
  'BMS_Nikhil': 'Nikhil Kapoor',
  'BMS_Aayush': 'Aayush Gupta',
  'Letterboxd_Karan': 'Karan Johar',
  'Letterboxd_Maya': 'Maya Lin',
  'Letterboxd_Elena': 'Elena Vance',
  'Google_Sneha': 'Sneha Reddy'
};

function ensureCatalogSeeded() {
  const findMovie = db.prepare('SELECT id FROM movies WHERE LOWER(title) = LOWER(?)');
  const insertMovie = db.prepare(`
    INSERT INTO movies (title, genre, release_year, director, description, poster_url)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const findReview = db.prepare(`
    SELECT id FROM reviews
    WHERE movie_id = ? AND LOWER(reviewer_name) = LOWER(?) AND LOWER(source) = LOWER(?)
  `);
  const insertReview = db.prepare(`
    INSERT INTO reviews (movie_id, reviewer_name, rating, comment, source)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const m of catalogMovies) {
    let existing = findMovie.get(m.title);
    let movieId;
    if (!existing) {
      const info = insertMovie.run(m.title, m.genre, m.release_year, m.director, m.description, m.poster_url || '');
      movieId = info.lastInsertRowid;
    } else {
      movieId = existing.id;
    }

    for (const r of m.reviews) {
      const revExists = findReview.get(movieId, r.reviewer_name, r.source);
      if (!revExists) {
        insertReview.run(movieId, r.reviewer_name, r.rating, r.comment, r.source);
      }
    }
  }
}

function getMultiSourceSyncCandidates(movie) {
  const title = movie.title || 'This film';
  const year = movie.release_year || 'Recent';
  const genre = (movie.genre || 'cinema').toLowerCase();
  const director = movie.director ? ` by ${movie.director}` : '';

  return [
    // Critics
    {
      reviewer_name: 'Mark Kermode',
      rating: 4,
      comment: `Critics highlight ${title}'s craftsmanship${director} and confident ${genre} storytelling.`,
      source: 'Rotten Tomatoes (Critics)'
    },
    {
      reviewer_name: 'Stephanie Zacharek',
      rating: 4,
      comment: `${title} (${year}) balances sharp pacing with standout lead performances that anchor every scene.`,
      source: 'Rotten Tomatoes (Critics)'
    },
    {
      reviewer_name: 'A. O. Scott',
      rating: 5,
      comment: `A bold, richly textured ${genre} entry that rewards attentive viewing.`,
      source: 'Metacritic'
    },
    {
      reviewer_name: 'Richard Roeper',
      rating: 4,
      comment: `Well-staged, memorable, and far more engaging than typical ${genre} releases.`,
      source: 'Metacritic'
    },
    // General Public
    {
      reviewer_name: 'Siddharth Nair',
      rating: 5,
      comment: `Strong IMDb user consensus for ${title} (${year}) praising its pacing and lead performances.`,
      source: 'IMDb'
    },
    {
      reviewer_name: 'Daniel Carter',
      rating: 4,
      comment: `Watched ${title} on a whim and was hooked within the first 15 minutes. Easy 4 stars.`,
      source: 'IMDb'
    },
    {
      reviewer_name: 'Rachel Brooks',
      rating: 5,
      comment: `General audiences rated ${title} highly for pure entertainment and rewatch value.`,
      source: 'Rotten Tomatoes (Audience)'
    },
    {
      reviewer_name: 'Jason Miller',
      rating: 4,
      comment: `Loved the soundtrack and ending—definitely worth watching with friends.`,
      source: 'Rotten Tomatoes (Audience)'
    },
    {
      reviewer_name: 'Vikram Joshi',
      rating: 5,
      comment: `Booked weekend tickets on BookMyShow—great theater atmosphere and audience reaction for ${title}.`,
      source: 'BookMyShow'
    },
    {
      reviewer_name: 'Pooja Nair',
      rating: 4,
      comment: `Housefull evening show and everyone stayed glued to the screen till the credits.`,
      source: 'BookMyShow'
    },
    {
      reviewer_name: 'Maya Lin',
      rating: 4,
      comment: `Logged ${title} (${year})—standout cinematography and memorable soundtrack.`,
      source: 'Letterboxd'
    },
    {
      reviewer_name: 'Neha Kapoor',
      rating: 4,
      comment: `Recommended watch for ${movie.genre || 'movie'} fans looking for a solid weekend pick.`,
      source: 'Google Reviews'
    }
  ];
}

ensureCatalogSeeded();

const updateLegacyName = db.prepare('UPDATE reviews SET reviewer_name = ? WHERE reviewer_name = ?');
for (const [oldName, newName] of Object.entries(legacyNameMap)) {
  updateLegacyName.run(newName, oldName);
}

module.exports = { db, getMultiSourceSyncCandidates };
