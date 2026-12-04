from django.contrib import admin
from .models import (
    GuidePage,
    GuideTopic,
    GuideBlock,
    GuideSource,
)

# Register your models here.
class GuideBlockInline(admin.StackedInline):
    model = GuideBlock
    extra = 0
    fields = (
        'block_type',
        'title',
        'content',
        'position',
        'is_published',
    )


class GuideSourceInline(admin.TabularInline):
    model = GuideSource
    extra = 0
    fields = (
        'text',
        'url',
        'position',
    )


@admin.register(GuideTopic)
class GuideTopicAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'page',
        'number',
        'position',
        'is_published',
        'updated_at',
    )

    list_filter = (
        'page',
        'is_published',
    )

    search_fields = (
        'title',
        'slug',
    )

    prepopulated_fields = {
        'slug': ('title',)
    }

    inlines = [
        GuideBlockInline,
        GuideSourceInline,
    ]


@admin.register(GuidePage)
class GuidePageAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'is_published',
        'updated_at',
    )

    search_fields = ('title',)


@admin.register(GuideBlock)
class GuideBlockAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'topic',
        'block_type',
        'position',
        'is_published',
    )

    list_filter = (
        'block_type',
        'is_published',
    )

    search_fields = (
        'title',
        'topic__title',
    )