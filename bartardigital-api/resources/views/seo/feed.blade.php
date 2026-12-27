{!! '<'.'?xml version="1.0" encoding="UTF-8"?>' !!}
<rss version="2.0"><channel><title>{{ config('app.name') }}</title><link>{{ env('STOREFRONT_URL') }}/blog</link><description>آخرین نوشته‌های برتر دیجیتال</description><language>fa-ir</language>
@foreach($items as $item)<item><title><![CDATA[{{ $item->title }}]]></title><link>{{ env('STOREFRONT_URL') }}/blog/{{ $item->slug }}</link><guid>{{ $item->id }}</guid><pubDate>{{ $item->published_at?->toRssString() }}</pubDate><description><![CDATA[{{ $item->excerpt }}]]></description></item>@endforeach
</channel></rss>
