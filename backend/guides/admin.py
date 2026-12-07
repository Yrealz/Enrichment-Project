from django.contrib import admin
from .models import (
    GuidePage,
    GuideTopic,
    GuideBlock,
    GuideSource,
)

class GuideBlockInline(admin.StackedInline):

    model = GuideBlock
    extra = 0


class GuideSourceInline(admin.TabularInline):

    model = GuideSource
    extra = 0


@admin.register(GuideTopic)
class GuideTopicAdmin(admin.ModelAdmin):

    list_display = [
        'title',
        'page',
        'number',
        'position',
        'is_published',
    ]

    list_editable = [
        'position',
        'is_published',
    ]

    inlines = [
        GuideBlockInline,
        GuideSourceInline,
    ]


@admin.register(GuidePage)
class GuidePageAdmin(admin.ModelAdmin):

    list_display = [
        'title',
        'is_published',
        'updated_at',
    ]


@admin.register(GuideBlock)
class GuideBlockAdmin(admin.ModelAdmin):

    list_display = [
        'title',
        'topic',
        'block_type',
        'updated_at',
    ]


@admin.register(GuideSource)
class GuideSourceAdmin(admin.ModelAdmin):

    list_display = [
        'text',
        'topic',
        'position',
    ]