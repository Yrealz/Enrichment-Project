from rest_framework import serializers
from .models import (
    GuidePage,
    GuideTopic,
    GuideBlock,
    GuideSource,
)


class GuideSourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = GuideSource
        fields = [
            'source_id',
            'text',
            'url',
            'position',
        ]


class GuideBlockSerializer(serializers.ModelSerializer):
    class Meta:
        model = GuideBlock
        fields = [
            'block_id',
            'block_type',
            'title',
            'content',
            'position',
        ]


class GuideTopicSerializer(serializers.ModelSerializer):
    blocks = serializers.SerializerMethodField()
    sources = GuideSourceSerializer(many=True, read_only=True)

    class Meta:
        model = GuideTopic
        fields = [
            'topic_id',
            'slug',
            'number',
            'title',
            'subtitle',
            'badge',
            'position',
            'blocks',
            'sources',
        ]

    def get_blocks(self, obj):
        blocks = obj.blocks.filter(
            is_published=True
        ).order_by('position')

        return GuideBlockSerializer(
            blocks,
            many=True
        ).data


class GuidePageSerializer(serializers.ModelSerializer):
    topics = serializers.SerializerMethodField()

    class Meta:
        model = GuidePage
        fields = [
            'page_id',
            'title',
            'subtitle',
            'topics',
        ]

    def get_topics(self, obj):
        topics = obj.topics.filter(
            is_published=True
        ).order_by('position')

        return GuideTopicSerializer(
            topics,
            many=True
        ).data