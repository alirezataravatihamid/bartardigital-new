<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BulkEditProductsRequest;
use App\Models\ProductBulkBatch;
use App\Services\Catalog\AdvancedBulkEditor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class AdvancedBulkController extends Controller
{
    public function __construct(private AdvancedBulkEditor $editor) {}

    public function __invoke(BulkEditProductsRequest $request): JsonResponse
    {
        return response()->json(['data' => $this->editor->save($request->validated('rows'), (string) $request->user()->id, $request->validated('request_key'))]);
    }

    public function preview(BulkEditProductsRequest $request): JsonResponse
    {
        return response()->json(['data' => $this->editor->preview($request->validated('rows'))]);
    }

    public function history(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->editor->history((string) $request->user()->id)]);
    }

    public function undo(Request $request, ProductBulkBatch $batch): JsonResponse
    {
        return response()->json(['data' => $this->editor->undo($batch, (string) $request->user()->id)]);
    }
}
