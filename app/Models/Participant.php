<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * Peserta ujian tanpa akun. Nomor peserta dibuat sistem (acak, unik di semua event) dan dibagikan sekolah;
 * nama diisi siswa saat pertama kali masuk lalu dikunci. Satu nomor hanya bisa punya satu attempt.
 */
class Participant extends Model
{
    /** Sama dengan token event: tanpa huruf/angka yang mudah tertukar (O/0, I/1). */
    private const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    protected $fillable = ['event_id', 'number', 'name', 'reentries', 'entered_at', 'last_entered_at'];

    protected function casts(): array
    {
        return [
            'reentries' => 'integer',
            'entered_at' => 'datetime',
            'last_entered_at' => 'datetime',
        ];
    }

    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }

    public function attempt(): HasOne
    {
        return $this->hasOne(Attempt::class);
    }

    /** Buat $count nomor peserta baru untuk event. Nomor 6 karakter "ABC-123", unik global. */
    public static function issue(Event $event, int $count): void
    {
        $now = now();

        while ($count > 0) {
            $batch = [];
            while (count($batch) < min($count, 500)) {
                $raw = '';
                for ($i = 0; $i < 6; $i++) {
                    $raw .= self::ALPHABET[random_int(0, strlen(self::ALPHABET) - 1)];
                }
                $batch[substr($raw, 0, 3).'-'.substr($raw, 3)] = true;
            }

            $numbers = array_diff(array_keys($batch), static::whereIn('number', array_keys($batch))->pluck('number')->all());

            static::insert(array_map(fn ($n) => [
                'event_id' => $event->id,
                'number' => $n,
                'created_at' => $now,
                'updated_at' => $now,
            ], array_values($numbers)));

            $count -= count($numbers);
        }
    }

    /** Samakan format input siswa: "abc 123" / "ABC123" -> "ABC-123". */
    public static function normalizeNumber(string $input): string
    {
        $raw = preg_replace('/[^A-Z0-9]/', '', strtoupper($input));

        return strlen($raw) === 6 ? substr($raw, 0, 3).'-'.substr($raw, 3) : $raw;
    }
}
