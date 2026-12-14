from django.db import models
from django.conf import settings


class GuidePage(models.Model):
    page_id = models.BigAutoField(primary_key=True)
    title = models.CharField(max_length=200)
    subtitle = models.TextField(blank=True)

    display_settings = models.JSONField(
        default=dict,
        blank=True,
    )
    
    is_published = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'guide_pages'
        ordering = ['page_id']

    def __str__(self):
        return self.title


class GuideTopic(models.Model):
    topic_id = models.BigAutoField(primary_key=True)

    page = models.ForeignKey(
        GuidePage,
        on_delete=models.CASCADE,
        related_name='topics'
    )

    slug = models.SlugField(max_length=100)
    number = models.PositiveIntegerField()
    title = models.CharField(max_length=200)
    subtitle = models.TextField(blank=True)
    badge = models.CharField(max_length=50, blank=True)

    position = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=True)

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_guide_topics'
    )

    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='updated_guide_topics'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'guide_topics'
        ordering = ['position']
        constraints = [
            models.UniqueConstraint(
                fields=['page', 'slug'],
                name='unique_topic_slug_per_page'
            )
        ]

    def __str__(self):
        return self.title


class GuideBlock(models.Model):

    BLOCK_TYPES = [
        ('custom', 'Konten panduan'),
    ]

    block_id = models.BigAutoField(primary_key=True)

    topic = models.ForeignKey(
        GuideTopic,
        on_delete=models.CASCADE,
        related_name='blocks'
    )

    block_type = models.CharField(
        max_length=30,
        choices=BLOCK_TYPES,
        default='custom'
    )

    title = models.CharField(max_length=255, blank=True)

    content = models.JSONField(default=dict)

    position = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=True)

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_guide_blocks'
    )

    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='updated_guide_blocks'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'guide_blocks'
        ordering = ['position']
        constraints = [
            models.UniqueConstraint(
                fields=['topic', 'block_type'],
                name='unique_block_type_per_topic'
            )
        ]

    def __str__(self):
        return f'{self.topic.title} - {self.title or self.block_type}'


class GuideSource(models.Model):
    source_id = models.BigAutoField(primary_key=True)

    topic = models.ForeignKey(
        GuideTopic,
        on_delete=models.CASCADE,
        related_name='sources'
    )

    text = models.TextField()
    url = models.URLField(max_length=1000, blank=True)

    position = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'guide_sources'
        ordering = ['position']

    def __str__(self):
        return self.text[:80]

class ResearchMaterials(models.Model):
    data = models.JSONField(default=dict)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "research_materials"

    def __str__(self):
        return "Materi SurveiKit"
    