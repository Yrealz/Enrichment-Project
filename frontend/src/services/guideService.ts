
import api from "../api/axios";
import type {
  GuidePageResponse,
  GuideTopic,
} from "../types/panduan.types";

export const getGuidePage = async (): Promise<GuidePageResponse> => {
  try {
    const response = await api.get<GuidePageResponse>("panduan/");

    console.log("=== DATA PANDUAN DARI DATABASE ===");
    console.log("Judul:", response.data.title);
    console.log("Jumlah topik:", response.data.topics?.length);
    console.log(
      "Slug topik:",
      response.data.topics?.map((topic) => topic.slug)
    );
    console.log("Seluruh data:", response.data);

    return response.data;
  } catch (error) {
    console.error(
      "Gagal mengambil data Panduan Kuesioner:",
      error
    );
    throw error;
  }
};

export const mapGuidePageData = (apiData: GuidePageResponse) => {
  const mappedTopics = (apiData.topics ?? []).map((topic) => {
    // Gabungkan konten seluruh blok
    const content = (topic.blocks ?? []).reduce(
      (result, block) => ({
        ...result,
        ...(block.content ?? {}),
      }),
      {} as Record<string, any>
    );

    return {
      ...topic,
      content,
    };
  });

  const findTopic = (slug: string) => {
    const topic = mappedTopics.find(
      (item) => item.slug === slug
    );

    if (!topic) {
      console.warn(
        `Topik dengan slug "${slug}" tidak ditemukan.`,
        "Slug yang tersedia:",
        mappedTopics.map((item) => item.slug)
      );

      return null;
    }

    return {
      title: topic.title,
      badge: topic.badge,
      subtitle: topic.subtitle,
      ...topic.content,
      sourceTitle: "Sumber",
      sources: topic.sources ?? [],
      source: (topic.sources ?? [])
        .map((item) => item.text)
        .join("\n"),
    };
  };

  return {
    ...apiData,
    breadcrumbHome: "Beranda",
    breadcrumbCurrent: "Panduan kuesioner",
    pageTitle: apiData.title,
    pageSubtitle: apiData.subtitle,
    sidebarHeading: "TOPIK PANDUAN",
    footerNote:
      "Rangkuman ini disusun dari buku dan artikel pada bagian Sumber.",

    topics: mappedTopics,

    topic1: findTopic("proses"),
    topic2: findTopic("aturan"),
    topic3: findTopic("cfa"),
  };
};
