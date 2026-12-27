// The 2027 shortlist. Keep it short: add an event only if you could name
// one reason to go. Nothing here is scraped; every date was looked up by hand.
//
// confirmed: true  -> the organiser has published the dates
// confirmed: false -> dates come from a third party; check before booking
// decide           -> optional real deadline (price rise, application cut-off).
//                     Without one, the planner suggests six weeks before the start.
const SHORTLIST_2027 = [
  {
    id: 'africa-tech-summit-2027',
    name: 'Africa Tech Summit Nairobi',
    start: '2027-02-10', end: '2027-02-11',
    place: 'Sarit Expo Centre, Nairobi',
    url: 'https://www.africatechsummit.com/',
    confirmed: true,
    note: 'Founders Day on 9 Feb'
  },
  {
    id: 'kubecon-eu-2027',
    name: 'KubeCon Europe',
    start: '2027-03-15', end: '2027-03-18',
    place: 'Fira Gran Via, Barcelona',
    url: 'https://events.linuxfoundation.org/kubecon-cloudnativecon-europe/',
    confirmed: true,
    decide: '2027-02-04', decideWhy: 'registration ends',
    note: 'Talk submissions closed'
  },
  {
    id: 'rise-of-ai-2027',
    name: 'Rise of AI',
    start: '2027-05-12', end: '2027-05-12',
    place: 'Logenhaus, Berlin',
    url: 'https://riseof.ai/',
    confirmed: true,
    decide: '2026-12-31', decideWhy: 'early bird ends, check site',
    note: 'From €899. Free livestream'
  },
  {
    id: 'icra-2027',
    name: 'ICRA',
    start: '2027-05-24', end: '2027-05-28',
    place: 'COEX, Seoul',
    url: 'https://2027.ieee-icra.org/',
    confirmed: true,
    note: 'Robotics research'
  },
  {
    id: 'hello-tomorrow-2027',
    name: 'Hello Tomorrow Summit',
    start: '2027-06-02', end: '2027-06-03',
    place: 'NDSM, Amsterdam',
    url: 'https://hello-tomorrow.org/',
    confirmed: true,
    decide: '2027-01-04', decideWhy: 'applications close, check site',
    note: 'Deep tech startups'
  },
  {
    id: 'wearedevelopers-2027',
    name: 'WeAreDevelopers World Congress',
    start: '2027-07-14', end: '2027-07-16',
    place: 'Messe Berlin',
    url: 'https://www.wearedevelopers.com/world-congress',
    confirmed: true,
    note: 'Speaker applications open'
  },
  {
    id: 'ifa-2027',
    name: 'IFA Berlin',
    start: '2027-09-03', end: '2027-09-07',
    place: 'Messe Berlin',
    url: 'https://www.ifa-berlin.com/',
    confirmed: true,
    note: 'Consumer tech'
  }
];

// The best-known world events from the 2026 calendar, with 2027 dates. They
// are only for browsing: status 'listed' keeps them out of the year view,
// "Coming up" and the calendar export until you choose to consider one.
const WORLD_2027 = [
  {
    id: 'ces-2027', status: 'listed',
    name: 'CES',
    start: '2027-01-06', end: '2027-01-09',
    place: 'Las Vegas',
    url: 'https://www.ces.tech/',
    confirmed: true,
    note: 'Consumer tech'
  },
  {
    id: 'mwc-2027', status: 'listed',
    name: 'MWC Barcelona',
    start: '2027-03-01', end: '2027-03-04',
    place: 'Fira Gran Via, Barcelona',
    url: 'https://www.mwcbarcelona.com/',
    confirmed: true,
    note: 'Mobile'
  },
  {
    id: 'gtc-2027', status: 'listed',
    name: 'NVIDIA GTC',
    start: '2027-03-15', end: '2027-03-18',
    place: 'San Jose and online',
    url: 'https://www.nvidia.com/gtc/',
    confirmed: true,
    note: 'AI and robotics. Also online'
  },
  {
    id: 'cloud-next-2027', status: 'listed',
    name: 'Google Cloud Next',
    start: '2027-04-13', end: '2027-04-15',
    place: 'Mandalay Bay, Las Vegas',
    url: 'https://www.googlecloudevents.com/next-vegas',
    confirmed: true,
    decide: '2027-01-27', decideWhy: 'early bird ends',
    note: 'Cloud and AI'
  },
  {
    id: 'vivatech-2027', status: 'listed',
    name: 'VivaTech',
    start: '2027-06-16', end: '2027-06-19',
    place: 'Paris Expo Porte de Versailles',
    url: 'https://vivatech.com/',
    confirmed: true,
    note: 'Startups'
  },
  {
    id: 'cvpr-2027', status: 'listed',
    name: 'CVPR',
    start: '2027-06-20', end: '2027-06-24',
    place: 'Seattle',
    url: 'https://cvpr.thecvf.com/Conferences/2027',
    confirmed: true,
    note: 'Computer vision'
  },
  {
    id: 'icml-2027', status: 'listed',
    name: 'ICML',
    start: '2027-07-31', end: '2027-08-06',
    place: 'Riocentro, Rio de Janeiro',
    url: 'https://icml.cc/Conferences/2027',
    confirmed: true,
    note: 'Machine learning. Abstracts due 14 Jan, papers 22 Jan'
  },
  {
    id: 'def-con-2027', status: 'listed',
    name: 'DEF CON 35',
    start: '2027-08-05', end: '2027-08-08',
    place: 'Las Vegas Convention Center',
    url: 'https://defcon.org/',
    confirmed: true,
    note: 'Security'
  },
  {
    id: 'web-summit-2027', status: 'listed',
    name: 'Web Summit',
    start: '2027-11-08', end: '2027-11-11',
    place: 'Lisbon',
    url: 'https://websummit.com/',
    confirmed: false,
    note: 'Startups'
  },
  {
    id: 'reinvent-2027', status: 'listed',
    name: 'AWS re:Invent',
    start: '2027-11-29', end: '2027-12-03',
    place: 'Las Vegas',
    url: 'https://aws.amazon.com/events/reinvent/',
    confirmed: true,
    note: 'Cloud and AI'
  }
];

if (typeof module !== 'undefined') module.exports = { SHORTLIST_2027, WORLD_2027 };
