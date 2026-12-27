<?php

declare(strict_types=1);
namespace App\Services\Auth;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
final class OtpService
{
    public function request(string $identifier):array{$identifier=self::normalize($identifier);$user=$this->findActiveUser($identifier);$code=(string)random_int(100000,999999);Cache::put($this->cacheKey($identifier),['code'=>$code,'user_id'=>$user?->id,'identifier'=>$identifier],now()->addMinutes(5));$this->deliver($identifier,$code);return ['accepted'=>true,'debug_code'=>app()->isLocal()?$code:null];}
    public function verify(string $identifier,string $code):?User{$identifier=self::normalize($identifier);$c=Cache::get($this->cacheKey($identifier));if(!is_array($c)||!hash_equals((string)($c['code']??''),$code))return null;Cache::forget($this->cacheKey($identifier));$user=!empty($c['user_id'])?User::query()->whereKey($c['user_id'])->where('is_active',true)->first():$this->createCustomer($identifier);return $user;}
    private function createCustomer(string $identifier):User{$email=str_contains($identifier,'@')?mb_strtolower($identifier):'mobile-'.$identifier.'@users.bartardigital.local';$mobile=str_contains($identifier,'@')?null:$identifier;$user=User::query()->firstOrCreate(['email'=>$email],['name'=>'کاربر برتر دیجیتال','mobile'=>$mobile,'password'=>Str::random(48),'email_verified_at'=>str_contains($identifier,'@')?now():null,'is_active'=>true]);$role=Role::query()->where('slug','customer')->first();if($role)$user->roles()->syncWithoutDetaching([$role->id]);return $user;}
    public static function normalize(string $i):string
    {
        $i=trim($i);
        if(str_contains($i,'@')) return mb_strtolower($i);
        $i=strtr($i,['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9','٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9']);
        $digits=preg_replace('/\D+/','',$i)?:$i;
        if(str_starts_with($digits,'0098')) $digits='0'.substr($digits,4);
        elseif(str_starts_with($digits,'98')&&strlen($digits)===12) $digits='0'.substr($digits,2);
        elseif(str_starts_with($digits,'9')&&strlen($digits)===10) $digits='0'.$digits;
        return $digits;
    }
    private function cacheKey(string $i):string{return 'auth.otp.'.hash('sha256',self::normalize($i));}
    private function findActiveUser(string $i):?User{return User::query()->where('is_active',true)->where(fn($q)=>str_contains($i,'@')?$q->where('email',$i):$q->where('mobile',$i)->orWhere('mobile',ltrim($i,'0')))->first();}
    private function deliver(string $identifier,string $code):void{if(str_contains($identifier,'@')){Mail::raw("کد ورود برتر دیجیتال: {$code}\nاین کد تا ۵ دقیقه معتبر است.",fn($m)=>$m->to($identifier)->subject('کد ورود برتر دیجیتال'));return;}$endpoint=(string)config('services.otp.endpoint');if($endpoint===''){Log::info('Local OTP generated.',['mobile'=>$identifier]);return;}try{Http::timeout(10)->withToken((string)config('services.otp.token'))->post($endpoint,['to'=>$identifier,'message'=>"کد ورود برتر دیجیتال: {$code}",'code'=>$code])->throw();}catch(\Throwable $e){Log::error('OTP SMS delivery failed.',['mobile'=>$identifier,'error'=>$e->getMessage()]);}}
}
