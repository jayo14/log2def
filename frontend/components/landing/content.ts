// Every claim here should match what the product does today.
// Reports are built from the template in backend/api/templates/lasustech_cs_v2.json.

export interface Chapter {
  tab: string;
  title: string;
  sections: string[];
  sample: { heading: string; text: string };
}

export const CHAPTERS: Chapter[] = [
  {
    tab: 'One',
    title: 'Introduction',
    sections: ['Background of SIWES', 'Objectives', 'Importance', 'Scope', 'Duration'],
    sample: {
      heading: '1.5 Duration of the Training',
      text: 'The training lasted twenty-four weeks, and was carried out in the network operations unit of the organisation.',
    },
  },
  {
    tab: 'Two',
    title: 'The organisation',
    sections: ['Brief history', 'Objectives', 'Structure', 'Organogram'],
    sample: {
      heading: '2.3 Organisational Structure',
      text: 'The organisation is headed by a Managing Director. The network operations unit reports to the Head of Technical Services.',
    },
  },
  {
    tab: 'Three',
    title: 'What you did',
    sections: ['Duties', 'Activities', 'Skills', 'Tools used', 'Challenges', 'Solutions'],
    sample: {
      heading: '3.2 Activities Performed',
      text: 'In the third week, I terminated network cables on the patch panel, tested each one, and mounted a new switch in the rack.',
    },
  },
  {
    tab: 'Four',
    title: 'Closing',
    sections: ['Summary', 'Conclusion', 'Recommendations'],
    sample: {
      heading: '4.3 Recommendations',
      text: 'Students should be given supervised time on live equipment earlier in the training period.',
    },
  },
];

export const STEPS = [
  {
    title: 'Photograph the pages',
    text: 'Use your phone camera or upload what you already have. Blurry, dark and low-resolution shots are flagged so you can retake them.',
  },
  {
    title: 'Check what it read',
    text: 'Words it could not make out are highlighted beside your page. You correct them, so a guess never reaches the report unnoticed.',
  },
  {
    title: 'Fill the gaps',
    text: 'Details found in your logbook are filled in for you. Then you answer a few short questions about the company and your work.',
  },
  {
    title: 'Edit and download',
    text: 'Read the whole report, change any section, then download it in Word and PDF.',
  },
];

// Also published as FAQ structured data in app/layout.tsx.
export const FAQS = [
  {
    q: 'Does it make up work I did not do?',
    a: 'It is built not to. Your activities are written from the logbook entries and answers you confirm. Only general parts, such as the background of SIWES, use standard text. Read everything before you submit it.',
  },
  {
    q: 'Will it match my school’s format?',
    a: 'Every report uses one four-chapter SIWES layout: A4, Times New Roman 12pt and 1.5 line spacing. The title page carries your school’s name. Only the LASUSTECH logo is built in, so at another school, add your logo and adjust the layout in the Word file.',
  },
  {
    q: 'When do I pay?',
    a: 'When you download. You can upload your logbook, generate the report and read it in full first.',
  },
  {
    q: 'Can I edit the report?',
    a: 'Yes. Every section opens in an editor and saves as you type. If you regenerate the report, the sections you edited stay as you left them.',
  },
  {
    q: 'Is this an official university service?',
    a: 'No. Log2Def is independent and does not replace your department’s submission process. Review the report with your supervisor.',
  },
];
