import json
from pathlib import Path

DATA_FILE = Path(__file__).resolve().parent / 'guide_data.json'

def load_guide_data():

    if not DATA_FILE.exists():
        raise FileNotFoundError(
            'guide_data.json tidak ditemukan. '
            'Jalankan export-guide-data.ts dari frontend terlebih dahulu.'
        )

    with open(DATA_FILE, 'r', encoding='utf-8') as file:
        data = json.load(file)

    required_fields = [
        'pageTitle',
        'pageSubtitle',
        'topics',
        'topic1',
        'topic2',
        'topic3',
    ]

    for field in required_fields:
        if field not in data:
            raise ValueError(
                f'Field {field} tidak ditemukan dalam guide_data.json'
            )

    return data


def prepare_guide_seed():

    data = load_guide_data()

    page_data = {
        'title': data['pageTitle'],
        'subtitle': data['pageSubtitle'],
        'is_published': True,
    }

    topics_data = []

    topic_content_map = {
        'proses': data['topic1'],
        'aturan': data['topic2'],
        'cfa': data['topic3'],
    }

    for position, topic in enumerate(data['topics']):

        slug = topic['id']

        content = topic_content_map.get(slug)

        if content is None:
            raise ValueError(
                f'Konten untuk topik {slug} tidak ditemukan.'
            )

        # Salin seluruh objek konten tanpa menghilangkan
        # nested object, array, atau field lainnya.
        content = dict(content)

        # Simpan metadata topik secara terpisah dari konten.
        topic_data = {
            'slug': slug,
            'number': topic['number'],
            'title': topic['title'],
            'subtitle': topic.get('subtitle', ''),
            'badge': topic.get('badge', ''),
            'position': position,
            'is_published': True,
            'content': content,
        }

        topics_data.append(topic_data)

    return {
        'page': page_data,
        'topics': topics_data,
    }


GUIDE_DATA = prepare_guide_seed()

