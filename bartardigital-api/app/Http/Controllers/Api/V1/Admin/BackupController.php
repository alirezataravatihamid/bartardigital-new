<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\DatabaseBackup;
use App\Services\Operations\DatabaseBackupService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;

final class BackupController extends Controller
{
    public function __construct(private DatabaseBackupService $backups) {}
    public function index(): JsonResponse { return response()->json(['data' => DatabaseBackup::query()->latest()->limit(100)->get()]); }
    public function store(): JsonResponse { return response()->json(['data' => $this->backups->create('admin')], Response::HTTP_CREATED); }
    public function download(DatabaseBackup $databaseBackup): BinaryFileResponse { return response()->download($this->backups->safePath($databaseBackup), $databaseBackup->name); }
    public function destroy(DatabaseBackup $databaseBackup): Response { $this->backups->delete($databaseBackup); return response()->noContent(); }
}
