<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('tka:finalize-expired')->everyFiveMinutes()->withoutOverlapping()->onOneServer();
