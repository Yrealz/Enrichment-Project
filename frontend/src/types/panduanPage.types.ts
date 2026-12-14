import type {
  AccordionStepItem,
  AvoidCardItem,
  CfaTableGroup,
} from '../components/panduan/PanduanReusable';

export interface PanduanPageData {
  breadcrumbHome: string;
  breadcrumbCurrent: string;
  pageTitle: string;
  pageSubtitle: string;
  sidebarHeading: string;
  footerNote: string;

  topics: {
    id: 'proses' | 'aturan' | 'cfa';
    number: number;
    title: string;
    subtitle: string;
    badge?: string;
  }[];

  topic1: Topic1Data;
  topic2: Topic2Data;
  topic3: Topic3Data;
}

export interface Topic1Data {
  title: string;
  intro: string;
  purposesTitle: string;
  purposes: {
    title: string;
    description: string;
    icon: 'message' | 'sparkles' | 'shield';
  }[];
  stepsTitle: string;
  steps: AccordionStepItem[];
  sourceTitle: string;
  source: string;
}

export interface Topic2Data {
  title: string;
  intro: string;
  chips: { id: string; label: string }[];

  sectionA: {
    title: string;
    a1Title: string;
    a1Cards: { title: string; description: string }[];
    a2Title: string;
    a2Text: string;
    a2Example: string;
    a3Title: string;
    a3OpenClosedTitle: string;
    a3OpenClosedCards: { title: string; description: string }[];
    a3PosNegTitle: string;
    a3PosNegText: string;
    a3PosCard: { label: string; text: string };
    a3NegCard: { label: string; text: string };
    a3PosNegNote: string;
    a3AvoidTitle: string;
    a3AvoidCards: AvoidCardItem[];
    a3LengthTip: string;
    a4Title: string;
    a4Text: string;
    a5Title: string;
    a5Cards: { title: string; description: string }[];
  };

  sectionB: {
    title: string;
    intro: string;
    flowTitle: string;
    flowSteps: string[];
    principles: {
      number: number;
      title: string;
      text: string;
    }[];
  };

  sectionC: {
    title: string;
    intro: string;
    chips: string[];
  };

  sourceTitle: string;
  source: string;
}

export interface Topic3Data {
  title: string;
  badge: string;
  subtitle: string;
  intro: string;
  paragraph: string;
  diagramTitle: string;
  diagramLatentLabel: string;
  diagramLatentCaption: string;
  diagramIndicators: string[];
  diagramIndicatorsCaption: string;
  diagramNote: string;
  termsTitle: string;
  terms: { title: string; description: string }[];
  tableTitle: string;
  tableGroups: CfaTableGroup[];
  stepsTitle: string;
  steps: AccordionStepItem[];
  sourceTitle: string;
  sources: { text: string; href: string }[];
}
