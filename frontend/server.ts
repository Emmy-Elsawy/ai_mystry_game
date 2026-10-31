import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- TYPE DEFINITIONS ---
export interface EvidenceItem {
  id: string;
  case_id: string;
  title: string;
  description: string;
  type: 'document' | 'forensic' | 'statement' | 'digital' | 'physical' | 'financial';
  source: string;
  timestamp: string;
  tags: string[];
}

export interface Suspect {
  id: string;
  case_id: string;
  name: string;
  role: string;
  background: string;
  statement: string;
  alibi: string;
  avatar_code: string; // identifier for SVG/Avatar badge
}

export interface PlayerSafeCase {
  id: string;
  case_number: string;
  title: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  level_name: string;
  level_number: number;
  summary: string;
  incident_report: string;
  incident_time: string;
  location: string;
  evidence_count: number;
  suspects: Suspect[];
  evidence: EvidenceItem[];
  banner_image: string;
  target_xp: number;
}

export interface ServerOnlyCaseTruth {
  culprit_id: string;
  culprit_name: string;
  motive: string;
  decisive_evidence_ids: string[];
  red_herring_evidence_ids: string[];
  connections: {
    evidence_1: string;
    evidence_2: string;
    type: 'contradiction' | 'supportive' | 'neutral';
    explanation: string;
  }[];
  official_debrief: string;
  key_findings: string[];
}

// --- SECURE IN-MEMORY / SERVER-AUTHORITATIVE CASE STORE ---
// Player-safe data (allowed to be sent before theory submission)
const PLAYER_SAFE_CASES: Record<string, PlayerSafeCase> = {
  'case-001': {
    id: 'case-001',
    case_number: 'CASE-001',
    title: 'The Forged Check',
    difficulty: 'EASY',
    level_name: 'ROOKIE DETECTIVE',
    level_number: 1,
    summary: 'A $285,000 cashier\'s check bearing the forged signature of Meridian CEO Eleanor Vance was cashed at First Heritage Bank moments before closing. Unravel the audit trail to unmask the internal fraudster.',
    incident_report: 'On Friday, October 24, at 4:15 PM, an urgent cashier\'s check numbered #CHK-8849 for $285,000 drawn against Meridian Holdings was presented and cleared at First Heritage Bank teller window 3. The transaction skipped standard dual-authorization protocols due to an alleged system downtime. At 6:20 PM, Meridian\'s executive office was notified of the withdrawal and immediately flagged it as completely unauthorized.',
    incident_time: 'October 24, 4:15 PM',
    location: 'First Heritage Bank, Financial District',
    evidence_count: 7,
    banner_image: '/src/assets/images/case_forged_check_1793085508345.jpg',
    target_xp: 350,
    suspects: [
      {
        id: 'suspect-101',
        case_id: 'case-001',
        name: 'Eleanor Vance',
        role: 'CEO, Meridian Holdings',
        background: 'Founder of Meridian Holdings. Highly disciplined corporate executive known for stringent internal checks. Exclusively signs legal instruments with an antique fountain pen.',
        statement: 'I never authorized or signed any check for $285,000. I was chairing our quarterly board meeting from 2:00 PM until 5:15 PM in the 40th-floor conference suite without break.',
        alibi: 'In executive boardroom with 12 board members and corporate counsel until 5:15 PM.',
        avatar_code: 'EV'
      },
      {
        id: 'suspect-102',
        case_id: 'case-001',
        name: 'Julian Reed',
        role: 'Chief Financial Officer',
        background: 'Manages corporate treasury and checkbooks. Holds direct access to the company vault and high-value cashier check vouchers.',
        statement: 'I processed routine payroll vouchers in the morning. I left the building early at 3:28 PM for a root canal dental appointment across town and didn\'t return until Monday.',
        alibi: 'Left Meridian HQ at 3:28 PM for an emergency dental procedure at Metro Dental Clinic.',
        avatar_code: 'JR'
      },
      {
        id: 'suspect-103',
        case_id: 'case-001',
        name: 'Marcus Bell',
        role: 'Senior Accounts Manager & Bank Liaison',
        background: 'Handles corporate banking relations with First Heritage Bank. Possesses supervisor override keys for teller transfers.',
        statement: 'A courier arrived at 4:10 PM with the check signed by Vance. The bank branch phone lines were static, and our automated validation queue was temporarily offline, so I expedited the manual teller clearance.',
        alibi: 'Present in the First Heritage Bank commercial teller department from 4:00 PM to 4:45 PM.',
        avatar_code: 'MB'
      }
    ],
    evidence: [
      {
        id: 'ev-101',
        case_id: 'case-001',
        title: 'Original Forged Check #CHK-8849',
        description: 'Physical cashier\'s check for $285,000 payable to "Apex Capital Partners". Features Eleanor Vance\'s signature. Visual inspection shows smooth rollerball ink rather than fountain pen strokes.',
        type: 'financial',
        source: 'First Heritage Bank Vault',
        timestamp: '16:15 Oct 24',
        tags: ['check', 'signature', 'banking']
      },
      {
        id: 'ev-102',
        case_id: 'case-001',
        title: 'Forensic Ink Chromatography Report',
        description: 'Lab analysis indicates the signature ink on #CHK-8849 is modern water-resistant black gel ink (Pilot G2 formula). In contrast, Eleanor Vance\'s personal Montblanc pen uses vintage iron-gall blue ink.',
        type: 'forensic',
        source: 'Forensic Document Lab',
        timestamp: '18:40 Oct 24',
        tags: ['ink', 'forensics', 'chemical']
      },
      {
        id: 'ev-103',
        case_id: 'case-001',
        title: 'Bank Teller Override Audit Log',
        description: 'First Heritage transaction logs confirm teller window 3 security bypass was initiated at 4:12 PM using supervisor credential token #SEC-991, assigned to Marcus Bell.',
        type: 'digital',
        source: 'First Heritage Server Logs',
        timestamp: '16:12 Oct 24',
        tags: ['override', 'bank_log', 'security']
      },
      {
        id: 'ev-104',
        case_id: 'case-001',
        title: 'Meridian Turnstile Access Records',
        description: 'Electronic turnstile badge logs show Julian Reed scanned out of Meridian tower at 15:28. Metro Dental Clinic CCTV confirms his arrival in their reception waiting room at 15:52.',
        type: 'document',
        source: 'Meridian Building Security',
        timestamp: '15:28 Oct 24',
        tags: ['turnstile', 'alibi', 'badge']
      },
      {
        id: 'ev-105',
        case_id: 'case-001',
        title: 'Urgent Offshore Debt Default Notice',
        description: 'A confidential collection letter addressed to Marcus Bell from an offshore casino in Macau demanding settlement of a $310,000 delinquent gambling debt due by October 25.',
        type: 'financial',
        source: 'Interception / Bell Personal Mailbox',
        timestamp: '09:00 Oct 22',
        tags: ['motive', 'debt', 'gambling']
      },
      {
        id: 'ev-106',
        case_id: 'case-001',
        title: 'Executive Boardroom Roll & Minutes',
        description: 'Official corporate board minutes signed by all 12 directors and external counsel verifying Eleanor Vance remained at the podium continuously between 14:00 and 17:15.',
        type: 'document',
        source: 'Meridian Legal Registry',
        timestamp: '17:20 Oct 24',
        tags: ['board_meeting', 'alibi', 'witness']
      },
      {
        id: 'ev-107',
        case_id: 'case-001',
        title: 'Discarded Signature Tracing Sheets',
        description: 'Recovered from the shredder bin in Marcus Bell\'s private accounts office: four practice sheets tracing Eleanor Vance\'s signature over light-box paper, executed with a black Pilot G2 pen.',
        type: 'physical',
        source: 'Accounts Office Shredder Bin',
        timestamp: '20:15 Oct 24',
        tags: ['forgery', 'practice', 'pen']
      }
    ]
  },
  'case-002': {
    id: 'case-002',
    case_number: 'CASE-002',
    title: 'The Fake Pilot',
    difficulty: 'MEDIUM',
    level_name: 'FIELD INVESTIGATOR',
    level_number: 2,
    summary: 'A luxury charter flight was commandeered by an impostor posing as an elite international captain. Uncover how the suspect bypassed airfield security and forged credential records.',
    incident_report: 'On November 12 at 18:20, TransGlobal charter flight TG-902 (Gulfstream G650) departed Metro City Executive Airfield bound for Geneva with a high-value courier cargo. Forty minutes into flight, regional FAA radar dispatched an emergency alert: the assigned pilot license #ATP-884920 registered to Captain Thomas Wright belonged to an aviator hospitalized in Zurich. The plane was recalled to base, but the pilot disappeared during the ramp lockdown.',
    incident_time: 'November 12, 18:20',
    location: 'Metro City Executive Airfield, Hangar 4',
    evidence_count: 7,
    banner_image: '/src/assets/images/case_fake_pilot_1793085507995.jpg',
    target_xp: 450,
    suspects: [
      {
        id: 'suspect-201',
        case_id: 'case-002',
        name: 'Gregory Hall',
        role: 'Former Flight Instructor & Aviation Consultant',
        background: 'Discharged from commercial flight academy five years ago for falsifying logbook hours. Known for sophisticated identity theft and aviation memorabilia forgery.',
        statement: 'I was simply consulting for Aerolink Charter brokers. I inspected the pre-flight aircraft documentation at 16:00 and left the airport by 17:00.',
        alibi: 'Claims he was dining at the Airport Skyview Lounge between 17:30 and 19:30.',
        avatar_code: 'GH'
      },
      {
        id: 'suspect-202',
        case_id: 'case-002',
        name: 'Sofia Chen',
        role: 'First Officer / Co-Pilot',
        background: 'Licensed commercial co-pilot with 2,400 flight hours. Flew the right-hand seat during TG-902 takeoff and emergency turnaround.',
        statement: 'The captain wore a standard uniform with 4 gold stripes and had a spotless flight kit. During pre-flight checks, he fumbled with the modern Rockwell Collins avionics, but I assumed he was used to older glass cockpits.',
        alibi: 'Aboard the aircraft in the cockpit continuously from 17:45 until safe landing at 19:35.',
        avatar_code: 'SC'
      },
      {
        id: 'suspect-203',
        case_id: 'case-002',
        name: 'Vincent Drake',
        role: 'Airfield Operations & Ramp Security Chief',
        background: 'Responsible for issuing flight line tarmac badges and verifying pilot identification cards against FAA databases.',
        statement: 'Our terminal biometric scanners experienced a voltage spike. I personally inspected Captain Wright\'s credentials and issued his tarmac pass according to standard manual protocol.',
        alibi: 'Supervising the executive ramp and hangar 4 gate operations throughout the afternoon.',
        avatar_code: 'VD'
      }
    ],
    evidence: [
      {
        id: 'ev-201',
        case_id: 'case-002',
        title: 'Abandoned Captain\'s Uniform & Epaulettes',
        description: 'Four-stripe airline captain jacket and gold-braid cap discovered stashed behind nitrogen tanks in Hangar 4 locker #18. A dry-cleaning receipt inside leads to an alias.',
        type: 'physical',
        source: 'Hangar 4 Equipment Locker',
        timestamp: '19:45 Nov 12',
        tags: ['uniform', 'clothing', 'hangar']
      },
      {
        id: 'ev-202',
        case_id: 'case-002',
        title: 'Counterfeit FAA Airline Transport License',
        description: 'Laminated FAA ATP card found in the cockpit side pocket bearing Captain Thomas Wright\'s name and license number, but laminated over cardstock with uneven micro-printing.',
        type: 'document',
        source: 'TG-902 Cockpit',
        timestamp: '19:50 Nov 12',
        tags: ['license', 'forgery', 'credentials']
      },
      {
        id: 'ev-203',
        case_id: 'case-002',
        title: 'Ramp Security CCTV Footage',
        description: 'Security camera 4B footage at 17:15 shows Vincent Drake accepting a sealed padded envelope from Gregory Hall, followed immediately by Drake handing over an unlogged biometric access badge.',
        type: 'digital',
        source: 'Airport Security System',
        timestamp: '17:15 Nov 12',
        tags: ['cctv', 'bribe', 'security']
      },
      {
        id: 'ev-204',
        case_id: 'case-002',
        title: 'Cockpit Voice Recorder (CVR) Transcript',
        description: 'Audio records the Captain asking basic questions regarding G650 fly-by-wire stabilizer trim disconnects, exposing a fundamental lack of jet-type rating proficiency.',
        type: 'statement',
        source: 'FAA Aviation Investigation Unit',
        timestamp: '18:35 Nov 12',
        tags: ['audio', 'transcript', 'cockpit']
      },
      {
        id: 'ev-205',
        case_id: 'case-002',
        title: 'Terminal Regency Hotel Keycard',
        description: 'Found inside the jacket of the abandoned uniform: Room #408 keycard registered under guest name "Gregory Hall / AeroCorp Global". Hotel register shows check-in that morning.',
        type: 'physical',
        source: 'Uniform Pocket Exhibit',
        timestamp: '20:10 Nov 12',
        tags: ['hotel', 'keycard', 'alias']
      },
      {
        id: 'ev-206',
        case_id: 'case-002',
        title: 'Zurich University Hospital Patient Admissions',
        description: 'Official verified Swiss medical records confirming the real Captain Thomas Wright has been hospitalized in orthopedic surgery recuperation since November 8.',
        type: 'document',
        source: 'Zurich Cantonal Police Liaison',
        timestamp: '19:10 Nov 12',
        tags: ['hospital', 'alibi', 'real_pilot']
      },
      {
        id: 'ev-207',
        case_id: 'case-002',
        title: 'Bank Wire Receipt to Drake\'s Account',
        description: 'Financial forensic audit shows a $25,000 wire transferred from Gregory Hall\'s offshore account into Vincent Drake\'s private credit union account at 14:00 on the day of the flight.',
        type: 'financial',
        source: 'Financial Intelligence Unit (FIU)',
        timestamp: '14:00 Nov 12',
        tags: ['wire', 'bribery', 'bank']
      }
    ]
  },
  'case-003': {
    id: 'case-003',
    case_number: 'CASE-003',
    title: 'The Identity Behind the Fraud',
    difficulty: 'HARD',
    level_name: 'MASTER INVESTIGATOR',
    level_number: 3,
    summary: 'A sophisticated syndicate generated $14.5M in fraudulent synthetic loans by manipulating FinTech biometric algorithms and routing traffic through a decoy penthouse network.',
    incident_report: 'Between December 1 and December 15, six multinational digital banking consortiums reported an aggregate $14.5 million in fraudulent synthetic credit approvals. The fraud exploited a subtle mathematical flaw in CreditMesh biometric face-hash verifications. Cyber forensic tracking traced the command-and-control node to a luxury penthouse on Montgomery Street, but the leaseholder claims his network was hijacked as a decoy.',
    incident_time: 'December 15, 03:00',
    location: 'CreditMesh HQ & Montgomery St Penthouse',
    evidence_count: 7,
    banner_image: '/src/assets/images/case_identity_fraud_1793085509058.jpg',
    target_xp: 600,
    suspects: [
      {
        id: 'suspect-301',
        case_id: 'case-003',
        name: 'Dr. Aris Thorne',
        role: 'Chief Cryptographer & Security Auditor',
        background: 'Renowned biometric security researcher who authored the underlying elliptic-curve identity hashing library used across FinTech systems.',
        statement: 'I warned CreditMesh executive leadership six weeks ago about synthetic identity collision attacks in an internal memo. They ignored my warnings and slashed my security budget.',
        alibi: 'Lecturing at the International Cybersecurity Symposium in London from Dec 10 to Dec 16.',
        avatar_code: 'AT'
      },
      {
        id: 'suspect-302',
        case_id: 'case-003',
        name: 'Valerie Cross',
        role: 'VP of Identity & Scoring Algorithms, CreditMesh',
        background: 'Directly oversees CreditMesh identity validation pipelines and corporate production deployments. Has root commit access to verification servers.',
        statement: 'Our machine learning models operate autonomously. The security perimeter showed no unauthorized external penetrations; this breach must have been executed by an outside hacker exploiting Dante Morales\'s node.',
        alibi: 'Working late in CreditMesh Executive Suite during all recorded breach timestamps.',
        avatar_code: 'VC'
      },
      {
        id: 'suspect-303',
        case_id: 'case-003',
        name: 'Dante Morales',
        role: 'Algorithmic Arbitrage Trader & Penthouse Tenant',
        background: 'Runs automated high-frequency trading servers from his residential fiber connection. Possesses high-grade networking and GPU compute clusters.',
        statement: 'My home network was breached via a zero-day exploit on my edge firewall. I woke up to police warrants; I never authored or routed any loan generation scripts.',
        alibi: 'Asleep in his Montgomery penthouse apartment during the 03:00 AM loan disbursement wave.',
        avatar_code: 'DM'
      }
    ],
    evidence: [
      {
        id: 'ev-301',
        case_id: 'case-003',
        title: 'Synthesized Biometric Dataset Dump',
        description: 'A database of 1,200 synthetic identity avatars. Forensic watermarking reveals the biometric meshes were rendered using a private proprietary neural model trained on CreditMesh internal test corpora.',
        type: 'digital',
        source: 'Seized Command Server',
        timestamp: '03:15 Dec 15',
        tags: ['biometrics', 'dataset', 'synthetic']
      },
      {
        id: 'ev-302',
        case_id: 'case-003',
        title: 'Git Commit #B992F Secret Backdoor Code',
        description: 'Repository commit logs show an undocumented validation bypass committed to production identity engines. The author key is signed by Git user "V_Cross_Exec" using corporate VPN IP 10.40.2.14.',
        type: 'digital',
        source: 'CreditMesh Internal GitLab',
        timestamp: '23:45 Dec 11',
        tags: ['backdoor', 'commit', 'git']
      },
      {
        id: 'ev-303',
        case_id: 'case-003',
        title: 'Hardware Security Key (YubiKey 5C)',
        description: 'Physical YubiKey seized from Valerie Cross\'s office desk drawer. Cryptographic serial number matches the unique GPG signing key used in the unauthorized backdoor commit #B992F.',
        type: 'physical',
        source: 'Executive Suite 4B Desk',
        timestamp: '09:30 Dec 16',
        tags: ['yubikey', 'pgp', 'hardware']
      },
      {
        id: 'ev-304',
        case_id: 'case-003',
        title: 'Bermuda Shell Entity Financial Ledger',
        description: 'Bank records for "Aegis Horizon Holdings Ltd" in Bermuda. Received $13.8M in liquidated loan proceeds within 15 minutes of disbursement. The sole designated beneficial owner is Valerie Cross.',
        type: 'financial',
        source: 'International Banking Subpoena',
        timestamp: '14:20 Dec 16',
        tags: ['shell_company', 'beneficiary', 'offshore']
      },
      {
        id: 'ev-305',
        case_id: 'case-003',
        title: 'Montgomery Penthouse Firewall Packet Capture',
        description: 'Packet capture files reveal Dante Morales\'s router was hijacked by an external script spoofing its MAC address. The payload originated from CreditMesh Corporate Subnet 10.40.2.0/24.',
        type: 'digital',
        source: 'Montgomery Penthouse Router',
        timestamp: '02:50 Dec 15',
        tags: ['packet_capture', 'mac_spoof', 'decoy']
      },
      {
        id: 'ev-306',
        case_id: 'case-003',
        title: 'Dr. Thorne\'s Silenced Security Audit Memo',
        description: 'Formal internal memo stamped "HIGH RISK" written by Dr. Aris Thorne to the Board detailing the exact backdoor vulnerability. Attached emails show Valerie Cross marked the memo "Ignored / False Alarm".',
        type: 'document',
        source: 'CreditMesh Security Archives',
        timestamp: '10:00 Nov 02',
        tags: ['audit_memo', 'warning', 'silenced']
      },
      {
        id: 'ev-307',
        case_id: 'case-003',
        title: 'Voice-Encrypted Cayman Wire Audio Intercept',
        description: 'Audio intercept of an encrypted call to a Cayman trust officer authorizing final asset distribution. Spectral voice-matching analysis matches Valerie Cross with 99.8% biometric certainty.',
        type: 'statement',
        source: 'Federal Wiretap Intercept',
        timestamp: '04:10 Dec 15',
        tags: ['audio_intercept', 'voice_match', 'wire']
      }
    ]
  }
};

// --- SERVER-ONLY GROUND TRUTH & SOLUTION MATRIX ---
// NEVER sent directly to frontend before theory submission!
const SERVER_ONLY_TRUTH: Record<string, ServerOnlyCaseTruth> = {
  'case-001': {
    culprit_id: 'suspect-103',
    culprit_name: 'Marcus Bell',
    motive: 'Desperation to settle an imminent $310,000 delinquent gambling debt to an offshore syndicate before the October 25 deadline.',
    decisive_evidence_ids: ['ev-102', 'ev-103', 'ev-105', 'ev-107'],
    red_herring_evidence_ids: ['ev-104'],
    connections: [
      {
        evidence_1: 'ev-101',
        evidence_2: 'ev-102',
        type: 'contradiction',
        explanation: 'Contradiction: Check #CHK-8849 was signed with black Pilot G2 gel ink, whereas Eleanor Vance signs exclusively with vintage Montblanc blue iron-gall ink. Proves Vance did not personally sign the check.'
      },
      {
        evidence_1: 'ev-102',
        evidence_2: 'ev-107',
        type: 'supportive',
        explanation: 'Supportive Link: Discarded tracing sheets recovered from Marcus Bell\'s shredder were written with the exact same Pilot G2 gel pen formula found on the forged check.'
      },
      {
        evidence_1: 'ev-103',
        evidence_2: 'ev-105',
        type: 'supportive',
        explanation: 'Supportive Link: Marcus Bell\'s urgent $310,000 debt default notice matches the $285,000 forged check withdrawal, and Bell personally used his supervisor security token #SEC-991 to bypass dual teller verification.'
      },
      {
        evidence_1: 'ev-104',
        evidence_2: 'ev-106',
        type: 'neutral',
        explanation: 'Both pieces of evidence independently corroborate the airtight alibis of Eleanor Vance (board meeting) and Julian Reed (dental clinic), clearing them of presence at the bank counter.'
      },
      {
        evidence_1: 'ev-103',
        evidence_2: 'ev-107',
        type: 'supportive',
        explanation: 'Critical Proof: Marcus Bell had both the means (tracing sheets in his office) and the opportunity (manual teller override token) to execute the fraud.'
      }
    ],
    official_debrief: 'Senior Accounts Manager Marcus Bell faced violent debt collection from an offshore gambling syndicate. He stole blank voucher #CHK-8849, traced Eleanor Vance\'s signature using Pilot G2 pens in his office, and used his supervisor credentials to manually override teller validation at 4:12 PM, framing Vance and Reed.',
    key_findings: [
      'Forensic ink analysis definitively proved Vance\'s signature was forged with modern gel ink.',
      'Discarded practice tracings in Marcus Bell\'s office proved premeditation and direct forgery.',
      'Security override logs tied the transaction clearance directly to Marcus Bell\'s personal token.',
      'Financial records established Bell\'s urgent $310,000 gambling debt due within 24 hours.'
    ]
  },
  'case-002': {
    culprit_id: 'suspect-201',
    culprit_name: 'Gregory Hall',
    motive: 'Contracted by international black-market traffickers to divert and hijack high-value diplomatic transport cargo on flight TG-902.',
    decisive_evidence_ids: ['ev-202', 'ev-203', 'ev-205', 'ev-207'],
    red_herring_evidence_ids: [],
    connections: [
      {
        evidence_1: 'ev-202',
        evidence_2: 'ev-206',
        type: 'contradiction',
        explanation: 'Direct Contradiction: The cockpit license belonged to Captain Thomas Wright, but Zurich University Hospital records prove the real Captain Wright was hospitalized in Switzerland during the entire flight.'
      },
      {
        evidence_1: 'ev-201',
        evidence_2: 'ev-205',
        type: 'supportive',
        explanation: 'Direct Link: The abandoned Captain\'s uniform in Hangar 4 contained a hotel room keycard registered under Gregory Hall\'s confirmed identity at the Terminal Regency.'
      },
      {
        evidence_1: 'ev-203',
        evidence_2: 'ev-207',
        type: 'supportive',
        explanation: 'Bribery Nexus: CCTV video shows Hall passing a package to security chief Vincent Drake, corroborated by a $25,000 wire into Drake\'s account to procure unlogged tarmac access.'
      },
      {
        evidence_1: 'ev-202',
        evidence_2: 'ev-204',
        type: 'supportive',
        explanation: 'Competency Flaw: The counterfeit license was accompanied by cockpit voice records demonstrating the pilot was unfamiliar with Gulfstream G650 avionics, matching Hall\'s revoked background.'
      }
    ],
    official_debrief: 'Disgraced aviator Gregory Hall bribed airport security chief Vincent Drake with $25,000 for tarmac clearance, donned a counterfeit 4-stripe uniform, and presented a forged ATP license belonging to hospitalized Captain Thomas Wright. Hall planned to divert the aircraft, but was exposed by radar verification and cockpit audio inconsistencies.',
    key_findings: [
      'The genuine Captain Thomas Wright was verified hospitalized in Zurich.',
      'Hotel keycard in the abandoned captain\'s uniform linked directly to Gregory Hall.',
      'Bribe wire transfer of $25,000 tied airport security chief Vincent Drake to the conspiracy.',
      'Cockpit voice recordings revealed the impostor lacked basic type-rating training.'
    ]
  },
  'case-003': {
    culprit_id: 'suspect-302',
    culprit_name: 'Valerie Cross',
    motive: 'Embezzlement of $14.5M in loan capital transferred to offshore shell entities in Bermuda before planned corporate resignation.',
    decisive_evidence_ids: ['ev-302', 'ev-303', 'ev-304', 'ev-305'],
    red_herring_evidence_ids: ['ev-301'],
    connections: [
      {
        evidence_1: 'ev-302',
        evidence_2: 'ev-303',
        type: 'supportive',
        explanation: 'Incontrovertible Cryptographic Link: The backdoor commit #B992F was PGP-signed using the physical YubiKey seized directly from Valerie Cross\'s desk.'
      },
      {
        evidence_1: 'ev-304',
        evidence_2: 'ev-307',
        type: 'supportive',
        explanation: 'Financial & Biometric Match: Bermuda shell entity Aegis Horizon received $13.8M in loan proceeds, and intercepted wire audio matched Valerie Cross\'s voice with 99.8% precision.'
      },
      {
        evidence_1: 'ev-305',
        evidence_2: 'ev-302',
        type: 'contradiction',
        explanation: 'Frame-up Discovered: Packet analysis proves the Montgomery penthouse was a framed decoy; the malicious commands originated internally from CreditMesh corporate subnet 10.40.2.0.'
      },
      {
        evidence_1: 'ev-306',
        evidence_2: 'ev-302',
        type: 'supportive',
        explanation: 'Willful Malice: Dr. Thorne formally alerted leadership to the backdoor vulnerability weeks earlier, which Valerie Cross deliberately silenced to protect her planned operation.'
      }
    ],
    official_debrief: 'VP of Identity Valerie Cross architected an internal backdoor into CreditMesh\'s biometric matching engine, signed the malicious commit with her private hardware YubiKey, and spoofed tenant Dante Morales\'s penthouse IP as an unwitting proxy. She laundered $13.8M through her Bermuda entity Aegis Horizon before being intercepted.',
    key_findings: [
      'Physical YubiKey seized from Cross matched the PGP signature on the backdoor code.',
      'Beneficial ownership filings revealed Cross owned the Bermuda entity receiving the stolen $13.8M.',
      'Network forensic captures proved the penthouse traffic was a spoofed internal decoy.',
      'Voice biometric analysis confirmed Cross personally authorized the offshore liquidations.'
    ]
  }
};

// --- PLAYER PROGRESSION & SESSION STORE ---
interface PlayerSession {
  id: string;
  email: string;
  name: string;
  rank: string;
  xp: number;
  unlocked_cases: string[];
  completed_cases: string[];
  active_case_id: string;
  case_stages: Record<string, number>; // case_id -> current stage (1 to 7)
  investigations: Record<string, {
    viewed_evidence: string[];
    collected_evidence: string[];
    analyzed_pairs: [string, string][];
    followed_recommendations: string[];
    theory_submitted?: {
      suspect_id: string;
      evidence_ids: string[];
      reasoning: string;
      score: number;
      solved: boolean;
      submitted_at: string;
    };
  }>;
  achievements: {
    id: string;
    title: string;
    description: string;
    unlocked_at?: string;
    icon: string;
  }[];
  actions_log: {
    id: string;
    case_id: string;
    player_id: string;
    action_type: string;
    metadata: Record<string, any>;
    timestamp: string;
  }[];
}

const DEFAULT_ACHIEVEMENTS = [
  { id: 'first_clue', title: 'First Clue', description: 'Inspect your first piece of forensic evidence.', icon: 'Search' },
  { id: 'evidence_collector', title: 'Evidence Collector', description: 'Collect at least 4 key exhibits in an investigation.', icon: 'Briefcase' },
  { id: 'pattern_finder', title: 'Pattern Finder', description: 'Analyze evidence connections on the interactive board.', icon: 'Share2' },
  { id: 'contradiction_hunter', title: 'Contradiction Hunter', description: 'Uncover a critical factual conflict between clues.', icon: 'AlertTriangle' },
  { id: 'careful_investigator', title: 'Careful Investigator', description: 'Submit a theory supported by 3+ verified exhibits.', icon: 'FileCheck' },
  { id: 'case_closed', title: 'Case Closed', description: 'Successfully identify the culprit and solve a case.', icon: 'Award' },
  { id: 'master_detective', title: 'Master Detective', description: 'Solve all three official criminal investigations.', icon: 'ShieldCheck' }
];

function calculateRank(xp: number): string {
  if (xp >= 1200) return 'Master Investigator';
  if (xp >= 800) return 'Senior Detective';
  if (xp >= 450) return 'Field Investigator';
  if (xp >= 200) return 'Junior Investigator';
  return 'Rookie Detective';
}

const PLAYERS: Record<string, PlayerSession> = {
  'demo-player': {
    id: 'demo-player',
    email: 'detective@agency.internal',
    name: 'Detective J. Vance',
    rank: 'Rookie Detective',
    xp: 0,
    unlocked_cases: ['case-001', 'case-002', 'case-003'], // unlocked for evaluation demo mode
    completed_cases: [],
    active_case_id: 'case-001',
    case_stages: {
      'case-001': 1,
      'case-002': 1,
      'case-003': 1
    },
    investigations: {
      'case-001': { viewed_evidence: [], collected_evidence: [], analyzed_pairs: [], followed_recommendations: [] },
      'case-002': { viewed_evidence: [], collected_evidence: [], analyzed_pairs: [], followed_recommendations: [] },
      'case-003': { viewed_evidence: [], collected_evidence: [], analyzed_pairs: [], followed_recommendations: [] }
    },
    achievements: JSON.parse(JSON.stringify(DEFAULT_ACHIEVEMENTS)),
    actions_log: []
  }
};

function getOrCreatePlayer(playerId: string = 'demo-player'): PlayerSession {
  if (!PLAYERS[playerId]) {
    PLAYERS[playerId] = {
      id: playerId,
      email: `${playerId}@investigation.gov`,
      name: `Agent ${playerId.slice(0, 6)}`,
      rank: 'Rookie Detective',
      xp: 0,
      unlocked_cases: ['case-001', 'case-002', 'case-003'],
      completed_cases: [],
      active_case_id: 'case-001',
      case_stages: { 'case-001': 1, 'case-002': 1, 'case-003': 1 },
      investigations: {
        'case-001': { viewed_evidence: [], collected_evidence: [], analyzed_pairs: [], followed_recommendations: [] },
        'case-002': { viewed_evidence: [], collected_evidence: [], analyzed_pairs: [], followed_recommendations: [] },
        'case-003': { viewed_evidence: [], collected_evidence: [], analyzed_pairs: [], followed_recommendations: [] }
      },
      achievements: JSON.parse(JSON.stringify(DEFAULT_ACHIEVEMENTS)),
      actions_log: []
    };
  }
  return PLAYERS[playerId];
}

function checkAndAwardAchievements(player: PlayerSession, caseId: string) {
  const inv = player.investigations[caseId];
  if (!inv) return;

  const award = (id: string) => {
    const ach = player.achievements.find(a => a.id === id);
    if (ach && !ach.unlocked_at) {
      ach.unlocked_at = new Date().toISOString();
      player.xp += 50;
      player.rank = calculateRank(player.xp);
    }
  };

  if (inv.viewed_evidence.length >= 1) award('first_clue');
  if (inv.collected_evidence.length >= 4) award('evidence_collector');
  if (inv.analyzed_pairs.length >= 1) award('pattern_finder');
}

// --- SERVER SETUP ---
async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // API ROUTER / MIDDLEWARE
  const router = express.Router();

  // AUTH ENDPOINTS
  router.post('/auth/signup', (req, res) => {
    const { email, password, name } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const playerId = 'user-' + Buffer.from(email).toString('hex').slice(0, 10);
    const player = getOrCreatePlayer(playerId);
    player.email = email;
    player.name = name || 'Detective ' + email.split('@')[0];
    return res.json({ success: true, player });
  });

  router.post('/auth/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Please enter valid credentials.' });
    }
    const playerId = 'user-' + Buffer.from(email).toString('hex').slice(0, 10);
    const player = getOrCreatePlayer(playerId);
    player.email = email;
    return res.json({ success: true, player });
  });

  router.post('/auth/forgot-password', (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required.' });
    return res.json({
      success: true,
      message: `Password reset directive dispatched to ${email}. If valid, follow security tokens.`
    });
  });

  router.get('/auth/me', (req, res) => {
    const playerId = (req.query.player_id as string) || 'demo-player';
    const player = getOrCreatePlayer(playerId);
    return res.json({ player });
  });

  // CASE LIST & DETAILS
  router.get('/cases', (req, res) => {
    const playerId = (req.query.player_id as string) || 'demo-player';
    const player = getOrCreatePlayer(playerId);

    const list = Object.values(PLAYER_SAFE_CASES).map(c => {
      const inv = player.investigations[c.id];
      const isCompleted = player.completed_cases.includes(c.id);
      const isUnlocked = player.unlocked_cases.includes(c.id);
      const stage = player.case_stages[c.id] || 1;
      const progress = isCompleted ? 100 : Math.round((stage / 7) * 100);

      return {
        id: c.id,
        case_number: c.case_number,
        title: c.title,
        difficulty: c.difficulty,
        level_name: c.level_name,
        level_number: c.level_number,
        summary: c.summary,
        incident_time: c.incident_time,
        location: c.location,
        evidence_count: c.evidence_count,
        banner_image: c.banner_image,
        target_xp: c.target_xp,
        is_unlocked: isUnlocked,
        is_completed: isCompleted,
        current_stage: stage,
        progress_percentage: progress,
        evidence_collected_count: inv ? inv.collected_evidence.length : 0
      };
    });

    return res.json({ cases: list, player });
  });

  router.get('/cases/:case_id', (req, res) => {
    const { case_id } = req.params;
    const caseData = PLAYER_SAFE_CASES[case_id];
    if (!caseData) return res.status(404).json({ error: 'Case not found' });

    const playerId = (req.query.player_id as string) || 'demo-player';
    const player = getOrCreatePlayer(playerId);
    const inv = player.investigations[case_id] || { viewed_evidence: [], collected_evidence: [], analyzed_pairs: [], followed_recommendations: [] };

    // Update active case
    player.active_case_id = case_id;

    return res.json({
      case: caseData,
      investigation: inv,
      current_stage: player.case_stages[case_id] || 1,
      is_completed: player.completed_cases.includes(case_id)
    });
  });

  // DETERMINISTIC RECOMMENDATION ENGINE
  // GET /cases/:case_id/recommendations?player_id=...
  router.get('/cases/:case_id/recommendations', (req, res) => {
    const { case_id } = req.params;
    const playerId = (req.query.player_id as string) || 'demo-player';
    const caseData = PLAYER_SAFE_CASES[case_id];
    const truthData = SERVER_ONLY_TRUTH[case_id];

    if (!caseData || !truthData) {
      return res.status(404).json({ error: 'Case not found' });
    }

    const player = getOrCreatePlayer(playerId);
    const inv = player.investigations[case_id] || { viewed_evidence: [], collected_evidence: [], analyzed_pairs: [], followed_recommendations: [] };

    // Determine unexamined evidence items
    const unviewed = caseData.evidence.filter(e => !inv.viewed_evidence.includes(e.id));
    const uncollected = caseData.evidence.filter(e => !inv.collected_evidence.includes(e.id));

    const recommendations: Array<{
      evidence_id: string;
      title: string;
      reason: string;
      priority: 'CRITICAL' | 'HIGH' | 'RECOMMENDED';
    }> = [];

    // Prioritize decisive evidence that hasn't been collected or viewed yet
    for (const decId of truthData.decisive_evidence_ids) {
      if (recommendations.length >= 3) break;
      const item = caseData.evidence.find(e => e.id === decId);
      if (!item) continue;

      if (!inv.viewed_evidence.includes(decId)) {
        recommendations.push({
          evidence_id: decId,
          title: item.title,
          reason: 'This exhibit provides forensic validation essential for testing suspect alibis.',
          priority: 'CRITICAL'
        });
      } else if (!inv.collected_evidence.includes(decId)) {
        recommendations.push({
          evidence_id: decId,
          title: item.title,
          reason: 'Consider archiving this verified clue to your investigation binder for cross-examination.',
          priority: 'HIGH'
        });
      }
    }

    // Recommend pairs with unresolved contradictions
    for (const conn of truthData.connections) {
      if (recommendations.length >= 3) break;
      if (conn.type === 'contradiction') {
        const item1 = caseData.evidence.find(e => e.id === conn.evidence_1);
        const item2 = caseData.evidence.find(e => e.id === conn.evidence_2);
        const hasAnalyzed = inv.analyzed_pairs.some(
          ([a, b]) => (a === conn.evidence_1 && b === conn.evidence_2) || (a === conn.evidence_2 && b === conn.evidence_1)
        );

        if (!hasAnalyzed && item1 && item2) {
          if (!recommendations.some(r => r.evidence_id === item1.id)) {
            recommendations.push({
              evidence_id: item1.id,
              title: item1.title,
              reason: 'Cross-referencing this clue on the board may illuminate a direct factual inconsistency.',
              priority: 'HIGH'
            });
          }
        }
      }
    }

    // Fill remaining recommendation slots with other unviewed clues
    for (const item of unviewed) {
      if (recommendations.length >= 3) break;
      if (!recommendations.some(r => r.evidence_id === item.id)) {
        recommendations.push({
          evidence_id: item.id,
          title: item.title,
          reason: 'Examining this record will broaden your situational awareness of the timeline.',
          priority: 'RECOMMENDED'
        });
      }
    }

    return res.json({
      case_id,
      recommendations,
      count: recommendations.length,
      player_viewed_count: inv.viewed_evidence.length,
      player_collected_count: inv.collected_evidence.length
    });
  });

  // RECORD ACTIONS (evidence_viewed, evidence_collected, pair_analyzed, recommendation_followed, stage_transition)
  // POST /actions
  router.post('/actions', (req, res) => {
    const { case_id, player_id, action_type, metadata = {} } = req.body;
    if (!case_id || !action_type) {
      return res.status(400).json({ error: 'case_id and action_type are required' });
    }

    const player = getOrCreatePlayer(player_id);
    if (!player.investigations[case_id]) {
      player.investigations[case_id] = { viewed_evidence: [], collected_evidence: [], analyzed_pairs: [], followed_recommendations: [] };
    }
    const inv = player.investigations[case_id];

    // Log action
    const actionRecord = {
      id: 'act-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      case_id,
      player_id: player.id,
      action_type,
      metadata,
      timestamp: new Date().toISOString()
    };
    player.actions_log.unshift(actionRecord);

    // Apply action updates
    if (action_type === 'evidence_viewed' && metadata.evidence_id) {
      if (!inv.viewed_evidence.includes(metadata.evidence_id)) {
        inv.viewed_evidence.push(metadata.evidence_id);
        player.xp += 10;
      }
    } else if (action_type === 'evidence_collected' && metadata.evidence_id) {
      if (!inv.collected_evidence.includes(metadata.evidence_id)) {
        inv.collected_evidence.push(metadata.evidence_id);
        player.xp += 15;
      }
    } else if (action_type === 'recommendation_followed' && metadata.evidence_id) {
      if (!inv.followed_recommendations.includes(metadata.evidence_id)) {
        inv.followed_recommendations.push(metadata.evidence_id);
        player.xp += 15;
      }
    } else if (action_type === 'stage_transition' && metadata.new_stage) {
      const stageNum = Number(metadata.new_stage);
      if (stageNum > (player.case_stages[case_id] || 1)) {
        player.case_stages[case_id] = stageNum;
        player.xp += 25;
      }
    }

    player.rank = calculateRank(player.xp);
    checkAndAwardAchievements(player, case_id);

    return res.json({
      success: true,
      action: actionRecord,
      player_stats: {
        xp: player.xp,
        rank: player.rank,
        current_stage: player.case_stages[case_id] || 1
      }
    });
  });

  // GET ACTIONS / TIMELINE
  router.get('/actions', (req, res) => {
    const { case_id, player_id } = req.query;
    const player = getOrCreatePlayer(player_id as string);
    const logs = (case_id
      ? player.actions_log.filter(a => a.case_id === case_id)
      : player.actions_log
    ).slice(0, 50);

    return res.json({ actions: logs });
  });

  // EVIDENCE PAIR ANALYSIS
  // POST /evidence/analyze
  router.post('/evidence/analyze', (req, res) => {
    const { case_id, evidence_id_1, evidence_id_2, player_id } = req.body;
    if (!case_id || !evidence_id_1 || !evidence_id_2) {
      return res.status(400).json({ error: 'case_id, evidence_id_1, and evidence_id_2 are required' });
    }

    const truth = SERVER_ONLY_TRUTH[case_id];
    const caseData = PLAYER_SAFE_CASES[case_id];
    if (!truth || !caseData) return res.status(404).json({ error: 'Case data not found' });

    const player = getOrCreatePlayer(player_id);
    const inv = player.investigations[case_id] || { viewed_evidence: [], collected_evidence: [], analyzed_pairs: [], followed_recommendations: [] };

    // Record the analyzed pair
    const alreadyAnalyzed = inv.analyzed_pairs.some(
      ([a, b]) => (a === evidence_id_1 && b === evidence_id_2) || (a === evidence_id_2 && b === evidence_id_1)
    );
    if (!alreadyAnalyzed) {
      inv.analyzed_pairs.push([evidence_id_1, evidence_id_2]);
      player.xp += 20;
    }

    // Search for defined relationship
    const found = truth.connections.find(
      c => (c.evidence_1 === evidence_id_1 && c.evidence_2 === evidence_id_2) ||
           (c.evidence_1 === evidence_id_2 && c.evidence_2 === evidence_id_1)
    );

    let result = {
      evidence_1: evidence_id_1,
      evidence_2: evidence_id_2,
      connection_type: found ? found.type : 'neutral',
      confidence: found ? (found.type === 'contradiction' ? 'High' : 'Verified') : 'Inconclusive',
      explanation: found ? found.explanation : 'Forensic correlation analysis shows no direct causal or contradictory relationship between these two specific records.',
      key_discovery: found ? (found.type === 'contradiction' ? 'CRITICAL CONTRADICTION UNCOVERED' : 'CORROBORATING LEAD CONFIRMED') : undefined
    };

    if (found && found.type === 'contradiction') {
      const ach = player.achievements.find(a => a.id === 'contradiction_hunter');
      if (ach && !ach.unlocked_at) {
        ach.unlocked_at = new Date().toISOString();
        player.xp += 75;
      }
    }

    checkAndAwardAchievements(player, case_id);
    player.rank = calculateRank(player.xp);

    return res.json({ result, player_xp: player.xp, player_rank: player.rank });
  });

  // THEORY SUBMISSION & EVALUATION
  // POST /cases/:case_id/theory
  router.post('/cases/:case_id/theory', (req, res) => {
    const { case_id } = req.params;
    const { player_id, suspect_id, supporting_evidence_ids = [], reasoning_text = '' } = req.body;

    const truth = SERVER_ONLY_TRUTH[case_id];
    const caseData = PLAYER_SAFE_CASES[case_id];
    if (!truth || !caseData) return res.status(404).json({ error: 'Case data not found' });

    if (!suspect_id) {
      return res.status(400).json({ error: 'Please select a primary suspect.' });
    }
    if (supporting_evidence_ids.length === 0) {
      return res.status(400).json({ error: 'Please attach at least one supporting evidence exhibit.' });
    }
    if (!reasoning_text || reasoning_text.trim().length < 20) {
      return res.status(400).json({ error: 'Please elaborate your deductive reasoning (at least 20 characters).' });
    }

    const player = getOrCreatePlayer(player_id);
    const isCulpritCorrect = suspect_id === truth.culprit_id;

    // Decisive evidence score calculation
    let decisiveCount = 0;
    for (const decId of truth.decisive_evidence_ids) {
      if (supporting_evidence_ids.includes(decId)) decisiveCount++;
    }

    const decisiveRatio = decisiveCount / truth.decisive_evidence_ids.length;
    let score = 0;

    if (isCulpritCorrect) {
      score += 50; // Base points for correct culprit
      score += Math.round(decisiveRatio * 35); // Up to 35 points for decisive evidence
      score += Math.min(15, Math.round(reasoning_text.length / 15)); // Up to 15 points for reasoning depth
    } else {
      score = Math.max(15, Math.round(decisiveRatio * 25)); // Partial credit for good evidence connection
    }

    score = Math.min(100, score);
    const solved = isCulpritCorrect && score >= 70;

    // Store theory result
    if (!player.investigations[case_id]) {
      player.investigations[case_id] = { viewed_evidence: [], collected_evidence: [], analyzed_pairs: [], followed_recommendations: [] };
    }

    player.investigations[case_id].theory_submitted = {
      suspect_id,
      evidence_ids: supporting_evidence_ids,
      reasoning: reasoning_text,
      score,
      solved,
      submitted_at: new Date().toISOString()
    };

    // Stage progression to 7 (Final Reveal)
    player.case_stages[case_id] = 7;

    if (solved) {
      if (!player.completed_cases.includes(case_id)) {
        player.completed_cases.push(case_id);
        player.xp += caseData.target_xp;
      }

      // Unlock next case in sequence
      const caseKeys = ['case-001', 'case-002', 'case-003'];
      const currentIndex = caseKeys.indexOf(case_id);
      if (currentIndex !== -1 && currentIndex + 1 < caseKeys.length) {
        const nextCase = caseKeys[currentIndex + 1];
        if (!player.unlocked_cases.includes(nextCase)) {
          player.unlocked_cases.push(nextCase);
        }
      }

      // Award Case Closed achievement
      const ach = player.achievements.find(a => a.id === 'case_closed');
      if (ach && !ach.unlocked_at) ach.unlocked_at = new Date().toISOString();

      // Check if all 3 cases are closed
      if (player.completed_cases.length >= 3) {
        const masterAch = player.achievements.find(a => a.id === 'master_detective');
        if (masterAch && !masterAch.unlocked_at) masterAch.unlocked_at = new Date().toISOString();
      }
    }

    player.rank = calculateRank(player.xp);

    return res.json({
      success: true,
      solved,
      score,
      xp_awarded: solved ? caseData.target_xp : 25,
      can_reveal: true,
      player_stats: {
        xp: player.xp,
        rank: player.rank,
        completed_cases: player.completed_cases
      }
    });
  });

  // GATED FINAL REVEAL (Accessible ONLY after theory submission!)
  // GET /cases/:case_id/reveal?player_id=...
  router.get('/cases/:case_id/reveal', (req, res) => {
    const { case_id } = req.params;
    const playerId = (req.query.player_id as string) || 'demo-player';

    const truth = SERVER_ONLY_TRUTH[case_id];
    const caseData = PLAYER_SAFE_CASES[case_id];
    if (!truth || !caseData) return res.status(404).json({ error: 'Case data not found' });

    const player = getOrCreatePlayer(playerId);
    const theory = player.investigations[case_id]?.theory_submitted;

    if (!theory) {
      return res.status(403).json({
        error: 'ACCESS DENIED: The Official Case Reveal is locked until you submit your formal investigative theory in Stage 6.'
      });
    }

    const suspect = caseData.suspects.find(s => s.id === truth.culprit_id);
    const decisiveEvidence = caseData.evidence.filter(e => truth.decisive_evidence_ids.includes(e.id));

    return res.json({
      case_id,
      solved: theory.solved,
      score: theory.score,
      player_theory: theory,
      official_outcome: {
        culprit_id: truth.culprit_id,
        culprit_name: truth.culprit_name,
        culprit_role: suspect ? suspect.role : 'Perpetrator',
        motive: truth.motive,
        official_debrief: truth.official_debrief,
        key_findings: truth.key_findings,
        decisive_evidence: decisiveEvidence.map(d => ({ id: d.id, title: d.title, description: d.description })),
        contradictions: truth.connections.filter(c => c.type === 'contradiction')
      },
      player_rewards: {
        xp_earned: theory.solved ? caseData.target_xp : 25,
        total_xp: player.xp,
        current_rank: player.rank,
        next_case_unlocked: player.unlocked_cases.find(c => !player.completed_cases.includes(c)) || null
      }
    });
  });

  // REPLAY CASE STATE RESET
  router.post('/cases/:case_id/replay', (req, res) => {
    const { case_id } = req.params;
    const playerId = (req.body.player_id as string) || 'demo-player';
    const player = getOrCreatePlayer(playerId);

    player.case_stages[case_id] = 1;
    player.investigations[case_id] = {
      viewed_evidence: [],
      collected_evidence: [],
      analyzed_pairs: [],
      followed_recommendations: []
    };

    return res.json({ success: true, message: 'Case investigation reset for replay.' });
  });

  // PLAYER STATS & ACHIEVEMENTS
  router.get('/player/stats', (req, res) => {
    const playerId = (req.query.player_id as string) || 'demo-player';
    const player = getOrCreatePlayer(playerId);

    let totalEvidenceExamined = 0;
    Object.values(player.investigations).forEach(inv => {
      totalEvidenceExamined += inv.viewed_evidence.length;
    });

    return res.json({
      player: {
        id: player.id,
        email: player.email,
        name: player.name,
        rank: player.rank,
        xp: player.xp,
        completed_cases_count: player.completed_cases.length,
        in_progress_count: Object.keys(player.case_stages).filter(id => !player.completed_cases.includes(id)).length,
        evidence_examined_count: totalEvidenceExamined,
        achievements: player.achievements
      }
    });
  });

  // MOUNT ROUTER under both /api and root paths for maximum compatibility with client requests
  app.use('/api', router);
  app.use(router);

  // VITE OR STATIC SERVING
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AI Mystery Investigation] Game Engine running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Fatal Server Error:', err);
  process.exit(1);
});
