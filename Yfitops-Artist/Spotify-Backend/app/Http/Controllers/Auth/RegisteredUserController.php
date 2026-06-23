<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;

class RegisteredUserController extends Controller
{
    /**
     * Handle an incoming registration request.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function store(Request $request): Response
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:'.User::class],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'gender' => ['nullable', 'string', 'in:male,female,something else'], 
        ], [
            'email.unique' => 'Email này đã được liên kết với 1 tài khoản khác.',
        ]);

        $user = User::create([
            'display_name' => $request->name,
            'email' => $request->email,
            'password_hash' => Hash::make($request->string('password')),
            'gender' => $request->gender, 
        ]);

        event(new Registered($user));

        Auth::login($user);

        return response()->noContent();
    }
}
