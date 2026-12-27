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
    note: 'Founders Day runs the day before, on 9 February.'
  },
  {
    id: 'kubecon-eu-2027',
    name: 'KubeCon Europe',
    start: '2027-03-15', end: '2027-03-18',
    place: 'Fira Gran Via, Barcelona',
    url: 'https://events.linuxfoundation.org/kubecon-cloudnativecon-europe/',
    confirmed: true,
    decide: '2027-02-04', decideWhy: 'standard registration ends',
    note: 'The call for talks has closed, so this would be as an attendee.'
  },
  {
    id: 'rise-of-ai-2027',
    name: 'Rise of AI',
    start: '2027-05-12', end: '2027-05-12',
    place: 'Logenhaus, Berlin',
    url: 'https://riseof.ai/',
    confirmed: true,
    decide: '2026-12-31', decideWhy: 'early-bird price ends',
    note: 'The livestream is free. In-person passes are listed from €899. The organiser’s pages disagree on when early-bird pricing runs.'
  },
  {
    id: 'icra-2027',
    name: 'ICRA',
    start: '2027-05-24', end: '2027-05-28',
    place: 'COEX, Seoul',
    url: 'https://2027.ieee-icra.org/',
    confirmed: true,
    note: 'The IEEE robotics conference. Paper submission has closed. Registration opens in early February.'
  },
  {
    id: 'hello-tomorrow-2027',
    name: 'Hello Tomorrow Summit',
    start: '2027-06-02', end: '2027-06-03',
    place: 'NDSM, Amsterdam',
    url: 'https://hello-tomorrow.org/',
    confirmed: true,
    decide: '2027-01-04', decideWhy: 'startup challenge applications close',
    note: 'The organiser’s own pages disagree on whether applications are still open. Check first.'
  },
  {
    id: 'deep-learning-indaba-2027',
    name: 'Deep Learning Indaba',
    start: '2027-07-11', end: '2027-07-16',
    place: 'Johannesburg',
    url: 'https://deeplearningindaba.com/',
    confirmed: false,
    note: 'Dates and place come from a third-party listing, not the organiser.'
  },
  {
    id: 'wearedevelopers-2027',
    name: 'WeAreDevelopers World Congress',
    start: '2027-07-14', end: '2027-07-16',
    place: 'Messe Berlin',
    url: 'https://www.wearedevelopers.com/world-congress',
    confirmed: true,
    note: 'Speakers can apply through the organiser’s Sessionize page.'
  },
  {
    id: 'ifa-2027',
    name: 'IFA Berlin',
    start: '2027-09-03', end: '2027-09-07',
    place: 'Messe Berlin',
    url: 'https://www.ifa-berlin.com/',
    confirmed: true,
    note: 'Tickets are not on sale yet.'
  }
];

if (typeof module !== 'undefined') module.exports = { SHORTLIST_2027 };
