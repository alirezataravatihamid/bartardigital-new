<?php

declare(strict_types=1);

namespace App\Enums;

enum ContentVisibility: string
{
    case Public = 'public';
    case Private = 'private';
    case Password = 'password';
    case Members = 'members';
}
