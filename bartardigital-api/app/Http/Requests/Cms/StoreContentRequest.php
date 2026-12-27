<?php

declare(strict_types=1);

namespace App\Http\Requests\Cms;

use App\Enums\ContentStatus;
use App\Enums\ContentVisibility;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreContentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'content_type_id' => [
                'required',
                'ulid',
                'exists:cms_content_types,id',
            ],
            'title' => [
                'required',
                'string',
                'max:300',
            ],
            'slug' => [
                'required',
                'string',
                'max:320',
                Rule::unique('cms_contents')->where(
                    'content_type_id',
                    $this->input('content_type_id'),
                ),
            ],
            'excerpt' => ['nullable', 'string'],
            'content' => ['nullable', 'string'],
            'blocks' => ['nullable', 'array'],
            'blocks.*' => ['array'],
            'status' => [
                'required',
                Rule::enum(ContentStatus::class),
            ],
            'visibility' => [
                'sometimes',
                Rule::enum(ContentVisibility::class),
            ],
            'password' => [
                Rule::requiredIf(
                    fn (): bool => $this->input('visibility') === ContentVisibility::Password->value,
                ),
                'nullable',
                'string',
                'min:6',
                'max:255',
            ],
            'parent_id' => [
                'nullable',
                'ulid',
                'exists:cms_contents,id',
            ],
            'workflow_state_id' => [
                'nullable',
                'ulid',
                'exists:cms_workflow_states,id',
            ],
            'featured_media_id' => [
                'nullable',
                'ulid',
                'exists:cms_media,id',
            ],
            'template' => ['nullable', 'string', 'max:100'],
            'comment_status' => [
                'sometimes',
                Rule::in(['open', 'closed', 'registered']),
            ],
            'menu_order' => ['sometimes', 'integer', 'min:0'],
            'is_sticky' => ['sometimes', 'boolean'],
            'allow_indexing' => ['sometimes', 'boolean'],
            'scheduled_for' => [
                Rule::requiredIf(
                    fn (): bool => $this->input('status') === ContentStatus::Scheduled->value,
                ),
                'nullable',
                'date',
                'after:now',
            ],
            'published_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after:now'],
            'term_taxonomy_ids' => ['sometimes', 'array'],
            'term_taxonomy_ids.*' => [
                'ulid',
                'distinct',
                'exists:cms_term_taxonomy,id',
            ],
            'custom_fields' => ['sometimes', 'array'],
            'custom_fields.*.field_id' => [
                'required',
                'ulid',
                'distinct',
                'exists:cms_fields,id',
            ],
            'custom_fields.*.value' => ['present'],
            'seo' => ['sometimes', 'array'],
            'seo.meta_title' => ['nullable', 'string', 'max:70'],
            'seo.meta_description' => ['nullable', 'string', 'max:200'],
            'seo.canonical_url' => ['nullable', 'url', 'max:2048'],
            'seo.robots_index' => ['sometimes', 'boolean'],
            'seo.robots_follow' => ['sometimes', 'boolean'],
            'seo.robots_noarchive' => ['sometimes', 'boolean'],
            'seo.robots_nosnippet' => ['sometimes', 'boolean'],
            'seo.robots_noimageindex' => ['sometimes', 'boolean'],
            'seo.focus_keyphrase' => ['nullable', 'string', 'max:255'],
            'seo.keyphrase_synonyms' => ['nullable', 'array'],
            'seo.keyphrase_synonyms.*' => ['string', 'max:255'],
            'seo.is_cornerstone' => ['sometimes', 'boolean'],
            'seo.og_title' => ['nullable', 'string', 'max:255'],
            'seo.og_description' => ['nullable', 'string', 'max:220'],
            'seo.og_image' => ['nullable', 'url', 'max:2048'],
            'seo.twitter_card' => [
                'nullable',
                Rule::in(['summary', 'summary_large_image']),
            ],
            'seo.twitter_title' => ['nullable', 'string', 'max:255'],
            'seo.twitter_description' => ['nullable', 'string', 'max:220'],
            'seo.twitter_image' => ['nullable', 'url', 'max:2048'],
            'seo.schema_type' => ['nullable', 'string', 'max:80'],
            'seo.schema_json' => ['nullable', 'array'],
            'seo.breadcrumb_title' => ['nullable', 'string', 'max:255'],
            'seo.sitemap_priority' => ['nullable', 'numeric', 'between:0,1'],
            'seo.sitemap_changefreq' => [
                'nullable',
                Rule::in([
                    'always',
                    'hourly',
                    'daily',
                    'weekly',
                    'monthly',
                    'yearly',
                    'never',
                ]),
            ],
            'seo.exclude_from_sitemap' => ['sometimes', 'boolean'],
        ];
    }
}
