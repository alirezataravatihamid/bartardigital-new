<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Queries\Cms\FeedQuery;
use Illuminate\Http\Response;

final class FeedController extends Controller
{
    public function __construct(private FeedQuery $query)
    {
    }

    public function __invoke(): Response
    {
        return response(view('seo.feed',['items' => $this->query->latest()])->render(), 200,['Content-Type' => 'application/rss+xml; charset=UTF-8']);
    }
}
