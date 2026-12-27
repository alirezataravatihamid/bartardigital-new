<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Services\Seo\SitemapService;
use Illuminate\Http\Response;

final class SitemapController extends Controller
{
    public function __construct(private SitemapService $service)
    {
    }

    public function __invoke(): Response
    {
        $entries = $this->service->entries();
        $xml = view('seo.sitemap',['entries' => $entries])->render();
        return response($xml, 200,['Content-Type' => 'application/xml; charset=UTF-8']);
    }
}
