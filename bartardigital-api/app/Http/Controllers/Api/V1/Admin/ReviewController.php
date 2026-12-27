<?php

declare(strict_types=1);
namespace App\Http\Controllers\Api\V1\Admin;
use App\Http\Controllers\Controller;
use App\Models\ProductReview;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
final class ReviewController extends Controller { public function index(Request $r):JsonResponse{$q=ProductReview::query()->with('product:id,name,slug')->latest();if($r->filled('status'))$q->where('status',$r->string('status'));return response()->json($q->paginate(50));} public function update(Request $r,ProductReview $review):JsonResponse{$review->update($r->validate(['status'=>['required',Rule::in(['pending','approved','rejected','spam'])]]));return response()->json(['data'=>$review->fresh('product:id,name,slug')]);} public function destroy(ProductReview $review):JsonResponse{$review->delete();return response()->json(['message'=>'دیدگاه حذف شد.']);} }
