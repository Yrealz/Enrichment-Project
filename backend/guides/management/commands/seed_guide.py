from django.core.management.base import BaseCommand
from django.db import transaction

from guides.models import (
    GuidePage,
    GuideTopic,
    GuideBlock,
    GuideSource,
)

from guides.seed_data import GUIDE_DATA

class Command(BaseCommand):

    help = 'Memasukkan seluruh materi Panduan Kuesioner ke database'

    @transaction.atomic
    def handle(self, *args, **options):

        page_data = GUIDE_DATA['page']

        # Membuat atau memperbarui halaman panduan
        page, created = GuidePage.objects.update_or_create(
            title=page_data['title'],
            defaults={
                'subtitle': page_data['subtitle'],
                'is_published': page_data['is_published'],
            }
        )

        if created:
            self.stdout.write(
                self.style.SUCCESS('Halaman panduan berhasil dibuat.')
            )
        else:
            self.stdout.write(
                self.style.WARNING('Halaman panduan diperbarui.')
            )

        # Memasukkan semua topik
        for topic_data in GUIDE_DATA['topics']:

            topic, _ = GuideTopic.objects.update_or_create(
                page=page,
                slug=topic_data['slug'],
                defaults={
                    'number': topic_data['number'],
                    'title': topic_data['title'],
                    'subtitle': topic_data['subtitle'],
                    'badge': topic_data['badge'],
                    'position': topic_data['position'],
                    'is_published': topic_data['is_published'],
                }
            )

            # Memasukkan seluruh isi materi ke JSONField
            block, _ = GuideBlock.objects.update_or_create(
                topic=topic,
                block_type='custom',
                defaults={
                    'title': topic_data['title'],
                    'content': topic_data['content'],
                    'position': 0,
                    'is_published': True,
                }
            )

            # Mengambil daftar sumber berdasarkan topik
            content = topic_data['content']

            sources = []

            # Topik CFA menyimpan sumber dalam bentuk array.
            if 'sources' in content:
                sources = content['sources']

            # Topik proses dan aturan menyimpan sumber sebagai teks.
            elif content.get('source'):
                sources = [
                    {
                        'text': content['source'],
                        'href': '',
                    }
                ]

            # Sinkronisasi sumber berdasarkan urutan
            GuideSource.objects.filter(topic=topic).delete()

            for position, source in enumerate(sources):

                if isinstance(source, str):
                    source_text = source
                    source_url = ''

                else:
                    source_text = source.get('text', '')
                    source_url = source.get(
                        'href',
                        source.get('url', '')
                    )

                if not source_text:
                    continue

                GuideSource.objects.create(
                    topic=topic,
                    text=source_text,
                    url=source_url,
                    position=position,
                )

            self.stdout.write(
                self.style.SUCCESS(
                    f'Topik "{topic.title}" berhasil disimpan.'
                )
            )

        self.stdout.write(
            self.style.SUCCESS(
                'Seluruh materi Panduan Kuesioner berhasil dimasukkan.'
            )
        )