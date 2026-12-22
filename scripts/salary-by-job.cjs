// Salary by job (issue #83): friendly names, groups and the 2027 pass check for data/salary-by-job.json.
// New year's figures: replace the jobs in the data file, then run the tests; they name any job below that no longer exists.
const DATA = require('../data/salary-by-job.json');

// Each run of jobs in the official list starts at the named job and belongs to the group
const RUNS = [
  ['managing director/chief executive officer', 'Managers and directors'],
  ['chemist', 'Science and data'],
  ['manufacturing engineer', 'Engineering and design'],
  ['commercial airline pilot', 'Drivers, transport and aviation'],
  ['general practitioner/physician', 'Healthcare'],
  ['university lecturer', 'Teaching and childcare'],
  ['accountant (excluding tax accountant)', 'Banking, finance and accounting'],
  ['management consultant', 'Business, HR, sales and marketing'],
  ['systems designer/analyst', 'IT and software'],
  ['advocate/solicitor (practising)', 'Law, media and social services'],
  ['assistant civil/structural engineer', 'Technicians and inspectors'],
  ['air transport service supervisor', 'Drivers, transport and aviation'],
  ['premises/facilities maintenance officer', 'Technicians and inspectors'],
  ['sonographer', 'Healthcare'],
  ['environmental inspector (environmental public health)', 'Technicians and inspectors'],
  ['paramedic', 'Healthcare'],
  ['credit/loans officer', 'Banking, finance and accounting'],
  ['business development executive', 'Business, HR, sales and marketing'],
  ['safety/security consultant', 'Office and customer service'],
  ['legal associate professional', 'Law, media and social services'],
  ['sports coach', 'Law, media and social services'],
  ['interior designer', 'Engineering and design'],
  ['library officer', 'Office and customer service'],
  ['chef (excluding pastry chef)', 'Restaurants, hotels and tourism'],
  ['computer systems operator', 'IT and software'],
  ['media/broadcasting operations technician', 'Technicians and inspectors'],
  ['preschool education teacher', 'Teaching and childcare'],
  ['non-ordained religious associate professional', 'Office and customer service'],
  ['bank teller', 'Banking, finance and accounting'],
  ['bill collector', 'Office and customer service'],
  ['bookkeeper', 'Banking, finance and accounting'],
  ['procurement/purchasing clerk', 'Office and customer service'],
  ['chief steward', 'Restaurants, hotels and tourism'],
  ['hair stylist/hairdresser', 'Shops, beauty and personal services'],
  ['housekeeper (hotel and related establishment)', 'Restaurants, hotels and tourism'],
  ['funeral director', 'Shops, beauty and personal services'],
  ['food service counter attendant', 'Restaurants, hotels and tourism'],
  ['child/after school care centre worker', 'Teaching and childcare'],
  ['healthcare assistant', 'Healthcare'],
  ['senior security supervisor', 'Security, cleaning and general work'],
  ['supervisor/general foreman (building and related trades)', 'Construction, trades and factory work'],
  ['train operator', 'Drivers, transport and aviation'],
  ['excavating/trench digging machine operator', 'Construction, trades and factory work'],
  ['airport mobile equipment operator', 'Drivers, transport and aviation'],
  ['cleaning supervisor', 'Security, cleaning and general work'],
  ['civil engineering/building construction labourer', 'Construction, trades and factory work'],
  ['hand packer', 'Security, cleaning and general work'],
  ['kitchen assistant', 'Restaurants, hotels and tourism'],
  ['waste collection/recycling/material recovery supervisor', 'Security, cleaning and general work'],
];
// Order on the page
const GROUPS = ['IT and software', 'Healthcare', 'Banking, finance and accounting', 'Engineering and design', 'Business, HR, sales and marketing', 'Science and data', 'Teaching and childcare', 'Restaurants, hotels and tourism', 'Managers and directors', 'Law, media and social services', 'Office and customer service', 'Technicians and inspectors', 'Drivers, transport and aviation', 'Construction, trades and factory work', 'Shops, beauty and personal services', 'Security, cleaning and general work'];

// Official name → [name shown, other words people search for]
const NAMES = {
  'software developer': ['Software engineer / developer', 'software engineer programmer coder full stack backend java python sde'],
  'web/mobile applications developer': ['Web / mobile app developer', 'frontend front end react android ios developer engineer'],
  'applications/systems programmer': ['Applications / systems programmer', 'coder software'],
  'systems designer/analyst': ['Systems analyst / designer', 'system analyst'],
  'ict business process consultant/business analyst': ['IT business analyst', 'ba business analyst consultant'],
  'enterprise/solution/software architect': ['Solution / software architect', 'solutions architect technical architect'],
  'ict quality assurance specialist': ['QA / software tester', 'testing test engineer quality assurance automation tester'],
  'artificial intelligence/machine learning engineer': ['AI / machine learning engineer', 'artificial intelligence ml ai engineer'],
  'devops engineer': ['DevOps engineer', 'sre site reliability platform engineer'],
  'cloud specialist': ['Cloud specialist', 'aws azure gcp cloud engineer'],
  'data engineer': ['Data engineer', 'etl big data'],
  'data scientist': ['Data scientist', 'machine learning analytics'],
  'statistical officer/data analyst': ['Data analyst', 'statistical officer analytics mis reporting'],
  'interaction designer': ['UX / interaction designer', 'ui ux product designer'],
  'multimedia-games developer/designer': ['Games / multimedia developer', 'game developer'],
  'network/server/applications/computer systems administrator': ['Network / systems administrator', 'network engineer system admin linux windows server'],
  'data/database administrator': ['Database administrator', 'dba oracle sql'],
  'data/database architect': ['Database architect', 'data architect'],
  'it infrastructure specialist': ['IT infrastructure specialist', 'infrastructure engineer'],
  'it infrastructure technician': ['IT infrastructure technician', ''],
  'it support technician': ['IT support technician', 'helpdesk help desk desktop support'],
  'ict auditor': ['IT auditor', 'information systems audit'],
  'ict service manager': ['IT service manager', 'itil service delivery manager'],
  'ict sales and services professional': ['IT sales professional', 'tech sales account executive'],
  'software and applications manager': ['Software / applications manager', 'engineering manager it manager software manager'],
  'network/communications/infrastructure manager': ['IT infrastructure manager', 'it manager network manager'],
  'chief information officer/chief technology officer/chief information security officer': ['CIO / CTO / CISO', 'chief technology information officer'],
  'cyber risk specialist': ['Cyber risk specialist', 'cybersecurity cyber security'],
  'security operations specialist': ['Cybersecurity operations specialist', 'soc analyst cyber security information security'],
  'threat analysis specialist': ['Cyber threat analyst', 'cybersecurity security analyst'],
  'website administrator/webmaster': ['Website administrator', 'webmaster'],
  'registered nurse and related nursing professional (excluding enrolled nurse)': ['Registered nurse', 'staff nurse nursing bsc gnm'],
  'enrolled/assistant nurse (excluding registered nurse)': ['Enrolled nurse', 'assistant nurse nursing'],
  'general practitioner/physician': ['Doctor (general practitioner)', 'gp physician mbbs medical officer'],
  'internal medicine physician': ['Doctor (internal medicine)', 'physician specialist'],
  'general dental practitioner': ['Dentist', 'dental bds'],
  'specialised dentist': ['Specialist dentist', 'orthodontist dental'],
  'pharmacist (patient care)': ['Pharmacist', 'pharmacy'],
  'diagnostic radiographer': ['Radiographer', 'x-ray xray mri ct technician'],
  'medical/pathology laboratory technician': ['Medical lab technician', 'laboratory pathology'],
  'nursing aide/assistant': ['Nursing aide', 'nurse assistant caregiver'],
  'healthcare assistant': ['Healthcare assistant', 'caregiver'],
  'accountant (excluding tax accountant)': ['Accountant', 'ca chartered accountant accounts'],
  'auditor (accounting)': ['Auditor', 'audit ca'],
  'assistant accountant': ['Assistant accountant', 'accounts executive'],
  'ledger/accounts clerk': ['Accounts clerk', 'accounts assistant ledger'],
  'payroll/wages clerk': ['Payroll clerk', 'payroll executive'],
  'compliance officer/risk analyst (financial)': ['Compliance officer / risk analyst', 'kyc aml'],
  'financial/investment adviser': ['Financial adviser', 'investment advisor wealth'],
  'fund/portfolio manager': ['Fund / portfolio manager', 'investment'],
  'financial analyst': ['Financial analyst', 'finance equity research investment banking cfa'],
  'budgeting/financial accounting manager': ['Finance manager', 'accounting accounts manager'],
  'financial services back office administrator': ['Bank back-office administrator', 'operations banking'],
  'business/financial project management professional': ['Project manager (business / finance)', 'project management pmp'],
  'personnel/human resource manager': ['HR manager', 'human resources'],
  'personnel/human resource officer': ['HR executive', 'human resources officer recruiter'],
  'personnel/human resource clerk': ['HR clerk', 'human resources assistant'],
  'human resource consultant (excluding executive search consultant)': ['HR consultant', 'human resources'],
  'executive search consultant': ['Recruiter / executive search consultant', 'recruitment headhunter'],
  'digital marketing professional': ['Digital marketing specialist', 'seo social media marketing'],
  'marketing strategy/planning professional': ['Marketing specialist', 'marketing executive'],
  'public relations/corporate communications professional': ['PR / communications specialist', 'public relations'],
  'sales manager': ['Sales manager', ''],
  'business development executive': ['Business development executive', 'bd sales'],
  'management executive': ['Management executive', 'admin executive administrator'],
  'operations officer (administrative)': ['Operations officer', 'operations executive'],
  'supply and distribution/logistics/warehousing manager': ['Logistics / supply chain manager', 'warehouse scm'],
  'logistics/production planner': ['Logistics / production planner', 'supply chain planner'],
  'procurement/purchasing manager': ['Procurement manager', 'purchase'],
  'purchasing agent': ['Purchasing agent', 'procurement executive buyer'],
  'building construction engineer': ['Construction engineer', 'site engineer building'],
  'civil engineer': ['Civil engineer', 'structural site engineer'],
  'mechanical engineer': ['Mechanical engineer', 'mech'],
  'building architect': ['Architect', 'architecture building'],
  'quality control/assurance engineer': ['Quality engineer', 'qa qc engineer'],
  'semi-conductor engineer': ['Semiconductor engineer', 'semi-conductor chip vlsi wafer'],
  'marine engineer': ['Marine engineer', 'ship'],
  'preschool education teacher': ['Preschool teacher', 'kindergarten childcare early childhood teacher'],
  'technical/vocational/commercial education institute teacher/trainer': ['Vocational teacher / trainer', 'lecturer polytechnic'],
  'university lecturer': ['University lecturer', 'professor'],
  'private tutor (academic)': ['Private tutor', 'tuition teacher'],
  'chef (excluding pastry chef)': ['Chef', 'cook sous chef kitchen indian restaurant'],
  'cook': ['Cook', 'kitchen indian restaurant'],
  'waiter': ['Waiter / waitress', 'server restaurant'],
  'captain waiter/waiter supervisor': ['Restaurant captain / supervisor', 'waiter'],
  'food service counter attendant': ['Food counter attendant', 'cafe fast food'],
  'receptionist (general)': ['Receptionist', 'front desk'],
  'cabin attendant/steward': ['Cabin crew', 'air hostess flight attendant steward'],
  'commercial airline pilot': ['Airline pilot', 'captain first officer'],
  'customer service officer/clerk': ['Customer service officer', 'customer support executive'],
  'contact centre information clerk': ['Call centre agent', 'contact center bpo'],
  'advocate/solicitor (practising)': ['Lawyer (practising)', 'advocate solicitor'],
  'in-house legal counsel (excluding judiciary, ministries and statutory boards)': ['In-house legal counsel', 'lawyer'],
  'shop sales assistant': ['Shop sales assistant', 'retail salesman'],
  'cashier (general)': ['Cashier', 'supermarket'],
  'private security officer': ['Security officer', 'security guard'],
  'fork lift truck operator': ['Forklift operator', 'fork lift driver'],
  'lorry driver': ['Lorry driver', 'truck driver'],
  'trailer-truck driver': ['Trailer truck driver', 'prime mover'],
  'motorcycle delivery worker': ['Motorcycle delivery rider', 'food delivery rider'],
  'welder/flame cutter': ['Welder', 'fabrication'],
  'automotive mechanic': ['Car mechanic', 'automotive technician'],
  'civil engineering/building construction labourer': ['Construction worker', 'labourer building'],
  'office/commercial/industrial establishment indoor cleaner': ['Office cleaner', 'cleaning'],
  'hair stylist/hairdresser': ['Hairdresser', 'hair stylist salon barber'],
  'beautician': ['Beautician', 'beauty salon spa'],
  'managing director/chief executive officer': ['Managing director / CEO', 'chief executive'],
  'chief operating officer/general manager': ['COO / general manager', 'chief operating'],
};
// Shown first: the jobs people ask about most
const POPULAR = ['software developer', 'registered nurse and related nursing professional (excluding enrolled nurse)', 'accountant (excluding tax accountant)', 'data scientist', 'statistical officer/data analyst', 'devops engineer', 'ict business process consultant/business analyst', 'mechanical engineer', 'civil engineer', 'chef (excluding pastry chef)', 'preschool education teacher', 'digital marketing professional'];
// Jobs that need registration with a Singapore professional body before you can practise
const LICENSED = ['registered nurse and related nursing professional (excluding enrolled nurse)', 'enrolled/assistant nurse (excluding registered nurse)', 'general practitioner/physician', 'internal medicine physician', 'diagnostic radiologist', 'general dental practitioner', 'specialised dentist', 'pharmacist (patient care)', 'physiotherapist', 'occupational therapist', 'speech therapist', 'diagnostic radiographer', 'radiation therapist', 'optometrist', 'optician', 'traditional chinese medicine practitioner', 'advocate/solicitor (practising)', 'building architect'];

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tidy = (s) => (s[0].toUpperCase() + s.slice(1)).replace(/\bict\b/gi, 'IT').replace(/\bit (infra|support)/gi, 'IT $1').replace(/^Traditional chinese/, 'Traditional Chinese').replace(/([a-z)])\/([a-z])/g, '$1 / $2');

let group = '';
const starts = new Map(RUNS);
const JOBS = DATA.jobs.map((j) => {
  group = starts.get(j.name) || group;
  const [label, alt] = NAMES[j.name] || [tidy(j.name), ''];
  return { id: slug(label), label, alt, official: j.name, group, gross: j.gross, basic: j.basic, licensed: LICENSED.includes(j.name) };
});

// Runs in the page too. Passes count fixed monthly pay, so the check uses basic pay (no overtime or commission).
function passCheck(basic, age, fin, R) {
  var k = fin ? 'fin' : 'gen', a = Math.min(45, Math.max(23, age));
  var min = function (r) { return Math.round(r[0] + (r[1] - r[0]) * (a - 23) / 22); };
  var ep = min(R.ep[k]), sp = min(R.sp[k]);
  var fit = function (m) { return basic[1] >= m ? 'yes' : basic[2] >= m ? 'some' : 'no'; };
  var e = fit(ep), s = fit(sp);
  return { ep: ep, sp: sp, epFit: e, spFit: s, short: e === 'yes' ? 'EP level' : e === 'some' ? 'EP if higher paid' : s === 'yes' ? 'S Pass level' : s === 'some' ? 'S Pass if higher paid' : 'Below S Pass', level: e === 'yes' ? 'ok' : e === 'some' || s === 'yes' ? 'mid' : s === 'some' ? 'mid' : 'no' };
}
// Best matches first: name starts with the words, then name contains them, then other search words
function findJobs(list, q) {
  var w = q.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (!w) return [];
  var words = w.split(' ');
  return list.map(function (j, i) {
    var name = ' ' + j.label.toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ', all = name + (j.alt + ' ' + j.official).toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ';
    if (!words.every(function (x) { return all.indexOf(' ' + x) >= 0; })) return null;
    var exact = name.trim() === w || (' ' + j.alt + ' ').indexOf(' ' + w + ' ') >= 0;
    return { j: j, r: (name.indexOf(' ' + w) === 0 ? 0 : name.indexOf(' ' + w) > 0 ? 2 : 4) - (exact ? 1.5 : 0) - (j.pop ? .6 : 0) + i / 10000 };
  }).filter(Boolean).sort(function (a, b) { return a.r - b.r; }).map(function (x) { return x.j; });
}
module.exports = { DATA, JOBS, GROUPS, RUNS, NAMES, POPULAR, LICENSED, passCheck, findJobs };
