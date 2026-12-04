import api from "../api/axios";

export const getGuidePage = async () => {
    const response = await api.get('/panduan/');
    return response.data;
};

export const mapGuidePageData = (apiData: any) => {
  const mappedTopics = apiData.topics.map((topic: any) => {
    // Menggabungkan konten dari seluruh blok
    const content = topic.blocks.reduce(
      (result: any, block: any) => ({
        ...result,
        ...block.content,
      }),
      {}
    );

    return {
      ...topic,
      content,
    };
  });

  const findTopic = (slug: string) => {
    const topic = mappedTopics.find(
      (item: any) => item.slug === slug
    );

    if (!topic) return null;

    return {
      title: topic.title,
      badge: topic.badge,
      subtitle: topic.subtitle,
      ...topic.content,
      sourceTitle: 'Sumber',
      sources: topic.sources,
      source: topic.sources.map(
        (item: any) => item.text
      ).join('\n'),
    };
  };

  return {
    ...apiData,
    breadcrumbHome: 'Beranda',
    breadcrumbCurrent: 'Panduan kuesioner',
    pageTitle: apiData.title,
    pageSubtitle: apiData.subtitle,
    sidebarHeading: 'TOPIK PANDUAN',
    footerNote:
      'Rangkuman ini disusun dari buku dan artikel pada bagian Sumber.',
    topics: mappedTopics,
    topic1: findTopic('proses'),
    topic2: findTopic('aturan'),
    topic3: findTopic('cfa'),
  };
};
