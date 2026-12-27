<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Actions\Auth\AuthenticateUser;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\OtpRequest;
use App\Http\Requests\Auth\VerifyOtpRequest;
use App\Services\Auth\OtpService;
use App\Services\Notification\NotificationDispatcher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class AuthController extends Controller
{
    public function login(
        LoginRequest $request,
        AuthenticateUser $authenticate,
        NotificationDispatcher $notifications,
    ): JsonResponse {
        $result = $authenticate->execute(
            identifier: $request->string('identifier')->toString(),
            password: $request->string('password')->toString(),
            deviceName: $request->string('device_name')->toString(),
        );
        $notifications->admins('auth.login', 'ورود به حساب کاربری', "{$result['user']->name} وارد حساب خود شد.", [
            'action_url' => '/customers', 'entity_type' => 'user', 'entity_id' => $result['user']->id,
            'meta' => ['device_name' => $request->string('device_name')->toString()],
        ], false);

        return response()->json([
            'token' => $result['token'],
            'user' => [
                'id' => $result['user']->id,
                'name' => $result['user']->name,
                'email' => $result['user']->email,
                'mobile' => $result['user']->mobile,
            ],
        ]);
    }

    public function requestOtp(OtpRequest $request, OtpService $otp): JsonResponse
    {
        $result = $otp->request($request->string('identifier')->toString());

        $payload = [
            'message' => 'اگر حسابی با این مشخصات وجود داشته باشد، کد ورود ارسال می‌شود.',
        ];

        if (app()->environment(['local', 'testing']) && config('app.debug') && ! empty($result['debug_code'])) {
            $payload['debug_code'] = $result['debug_code'];
        }

        return response()->json($payload);
    }

    public function verifyOtp(
        VerifyOtpRequest $request,
        OtpService $otp,
        AuthenticateUser $authenticate,
        NotificationDispatcher $notifications,
    ): JsonResponse {
        $user = $otp->verify(
            $request->string('identifier')->toString(),
            $request->string('code')->toString(),
        );

        abort_unless($user !== null, 422, 'کد ورود صحیح یا منقضی شده است.');
        $result = $authenticate->issueToken($user, $request->string('device_name')->toString());
        $notifications->admins('auth.otp-login', 'ورود با کد یک‌بارمصرف', "{$user->name} با کد یک‌بارمصرف وارد شد.", [
            'action_url' => '/customers', 'entity_type' => 'user', 'entity_id' => $user->id,
            'meta' => ['device_name' => $request->string('device_name')->toString()],
        ], false);

        return response()->json([
            'token' => $result['token'],
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'mobile' => $user->mobile,
            ],
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $request->user()?->load('roles:id,name,slug'),
        ]);
    }

    public function setPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);
        $request->user()->update(['password' => $data['password']]);

        return response()->json(['message' => 'رمز عبور با موفقیت تنظیم شد.']);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'خروج با موفقیت انجام شد.',
        ]);
    }
}
