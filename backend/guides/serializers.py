from django.db import transaction
from rest_framework import serializers

from .models import (
    GuidePage,
    GuideTopic,
    GuideBlock,
    GuideSource,
    ResearchMaterials,
)


class GuideSourceSerializer(serializers.ModelSerializer):
    source_id = serializers.IntegerField(required=False)

    class Meta:
        model = GuideSource
        fields = [
            "source_id",
            "text",
            "url",
            "position",
        ]


class GuideBlockSerializer(serializers.ModelSerializer):
    block_id = serializers.IntegerField(required=False)

    class Meta:
        model = GuideBlock
        fields = [
            "block_id",
            "block_type",
            "title",
            "content",
            "position",
            "is_published",
        ]


class GuideTopicSerializer(serializers.ModelSerializer):
    blocks = serializers.SerializerMethodField()
    sources = GuideSourceSerializer(many=True, read_only=True)

    class Meta:
        model = GuideTopic
        fields = [
            "topic_id",
            "slug",
            "number",
            "title",
            "subtitle",
            "badge",
            "position",
            "blocks",
            "sources",
        ]

    def get_blocks(self, obj):
        blocks = obj.blocks.filter(
            is_published=True
        ).order_by("position")

        return GuideBlockSerializer(blocks, many=True).data


class GuidePageSerializer(serializers.ModelSerializer):
    topics = serializers.SerializerMethodField()

    class Meta:
        model = GuidePage
        fields = [
            "page_id",
            "title",
            "subtitle",
            "display_settings",
            "topics",
        ]

    def get_topics(self, obj):
        topics = obj.topics.filter(
            is_published=True
        ).order_by("position")

        return GuideTopicSerializer(topics, many=True).data



class GuideTopicAdminSerializer(serializers.ModelSerializer):
    topic_id = serializers.IntegerField(required=False)

    blocks = GuideBlockSerializer(
        many=True,
        required=False,
    )

    sources = GuideSourceSerializer(
        many=True,
        required=False,
    )

    class Meta:
        model = GuideTopic
        fields = [
            "topic_id",
            "slug",
            "number",
            "title",
            "subtitle",
            "badge",
            "position",
            "is_published",
            "blocks",
            "sources",
        ]

    def get_blocks(self, obj):
        blocks = obj.blocks.all().order_by("position")
        return GuideBlockSerializer(
            blocks,
            many=True
        ).data

    def get_sources(self, obj):
        sources = obj.sources.all().order_by("position")
        return GuideSourceSerializer(
            sources,
            many=True
        ).data

class GuidePageAdminSerializer(serializers.ModelSerializer):
    topics = GuideTopicAdminSerializer(many=True, required=False)

    display_settings = serializers.JSONField(
        required=False,
    )

    class Meta:
        model = GuidePage
        fields = [
            "page_id",
            "title",
            "subtitle",
            "display_settings",
            "is_published",
            "topics",
        ]

    @transaction.atomic
    def update(self, instance, validated_data):
        topics_data = validated_data.pop("topics", None)

        instance.title = validated_data.get("title", instance.title)
        instance.subtitle = validated_data.get(
            "subtitle", instance.subtitle
        )
        instance.display_settings = validated_data.get(
            "display_settings", instance.display_settings
        )
        instance.is_published = validated_data.get(
            "is_published", instance.is_published
        )
        instance.save()

        # Jika topics tidak dikirim, jangan menghapus topik.
        if topics_data is None:
            return instance

        existing_topic_ids = []

        for topic_data in topics_data:
            blocks_data = topic_data.pop("blocks", None)
            sources_data = topic_data.pop("sources", None)
            topic_id = topic_data.pop("topic_id", None)

            if topic_id:
                topic = GuideTopic.objects.get(
                    topic_id=topic_id,
                    page=instance,
                )

                for key, value in topic_data.items():
                    setattr(topic, key, value)

                topic.save()
            else:
                topic = GuideTopic.objects.create(
                    page=instance,
                    **topic_data,
                )

            existing_topic_ids.append(topic.topic_id)

            if blocks_data is not None:
                self._sync_blocks(topic, blocks_data)

            if sources_data is not None:
                self._sync_sources(topic, sources_data)

        # Topik yang tidak dikirim akan dihapus.
        GuideTopic.objects.filter(
            page=instance
        ).exclude(
            topic_id__in=existing_topic_ids
        ).delete()

        return instance

    def _sync_blocks(self, topic, blocks_data):
        existing_ids = []

        for block_data in blocks_data:
            block_id = block_data.pop("block_id", None)

            if block_id:
                block = GuideBlock.objects.get(
                    block_id=block_id,
                    topic=topic,
                )

                for key, value in block_data.items():
                    setattr(block, key, value)

                block.save()
            else:
                block = GuideBlock.objects.create(
                    topic=topic,
                    **block_data,
                )

            existing_ids.append(block.block_id)

        GuideBlock.objects.filter(
            topic=topic
        ).exclude(
            block_id__in=existing_ids
        ).delete()

    def _sync_sources(self, topic, sources_data):
        existing_ids = []

        for source_data in sources_data:
            source_id = source_data.pop("source_id", None)

            if source_id:
                source = GuideSource.objects.get(
                    source_id=source_id,
                    topic=topic,
                )

                for key, value in source_data.items():
                    setattr(source, key, value)

                source.save()
            else:
                source = GuideSource.objects.create(
                    topic=topic,
                    **source_data,
                )

            existing_ids.append(source.source_id)

        GuideSource.objects.filter(
            topic=topic
        ).exclude(
            source_id__in=existing_ids
        ).delete()


class ResearchMaterialsSerializer(serializers.ModelSerializer):
    class Meta:
        model = ResearchMaterials
        fields = [
            "id",
            "data",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "updated_at",
        ]
