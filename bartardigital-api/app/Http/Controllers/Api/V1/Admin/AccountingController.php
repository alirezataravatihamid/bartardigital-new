<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AccountingAccount;
use App\Models\AccountingJournalEntry;
use App\Services\Accounting\AccountingLedgerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class AccountingController extends Controller
{
    public function __construct(private AccountingLedgerService $ledger) {}

    public function accounts(): JsonResponse
    {
        return response()->json(['data' => AccountingAccount::query()->where('is_active', true)->orderBy('code')->get()]);
    }

    public function journals(Request $request): JsonResponse
    {
        $query=AccountingJournalEntry::query()->with(['lines.account:id,code,name,type','creator:id,name'])->latest('entry_date')->latest('created_at');
        if ($request->filled('from')) $query->whereDate('entry_date','>=',$request->string('from'));
        if ($request->filled('to')) $query->whereDate('entry_date','<=',$request->string('to'));
        if ($request->filled('q')) { $term=trim((string)$request->string('q')); $query->where(fn($q)=>$q->where('entry_no','like',"%{$term}%")->orWhere('description','like',"%{$term}%")->orWhere('reference','like',"%{$term}%")); }
        return response()->json($query->paginate(40)->withQueryString());
    }

    public function summary(Request $request): JsonResponse
    {
        $data=$request->validate(['from'=>['nullable','date'],'to'=>['nullable','date','after_or_equal:from']]);
        return response()->json(['data'=>$this->ledger->summary($data['from']??null,$data['to']??null)]);
    }

    public function store(Request $request): JsonResponse
    {
        $data=$request->validate([
            'entry_date'=>['required','date'],'description'=>['required','string','max:500'],'reference'=>['nullable','string','max:120'],
            'lines'=>['required','array','min:2'],'lines.*.account_id'=>['required','string','exists:accounting_accounts,id'],
            'lines.*.description'=>['nullable','string','max:500'],'lines.*.debit'=>['nullable','integer','min:0'],'lines.*.credit'=>['nullable','integer','min:0'],
        ]);
        return response()->json(['message'=>'سند حسابداری ثبت شد.','data'=>$this->ledger->manual($data,$request->user()?->id)],201);
    }

    public function sync(Request $request): JsonResponse
    {
        $data=$request->validate(['limit'=>['nullable','integer','between:1,2000']]);
        return response()->json(['message'=>'همگام‌سازی دفتر انجام شد.','data'=>$this->ledger->syncPaidOrders((int)($data['limit']??500))]);
    }
}
