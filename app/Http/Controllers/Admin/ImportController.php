<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Subject;
use App\Services\TryoutImporter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;
use JsonException;

class ImportController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('Admin/Import', [
            'subjects' => Subject::orderBy('sort')->get(['code', 'name', 'is_mandatory']),
        ]);
    }

    public function store(Request $request, TryoutImporter $importer): RedirectResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'max:5120', 'mimetypes:application/json,text/plain'],
            'replace' => ['boolean'],
        ], [], ['file' => 'file JSON']);

        try {
            $data = json_decode($request->file('file')->get(), true, flags: JSON_THROW_ON_ERROR);
            if (! is_array($data)) {
                throw new InvalidArgumentException('Isi file harus berupa objek JSON.');
            }
            $tryout = $importer->import($data, $request->boolean('replace'));
        } catch (JsonException $e) {
            return back()->withErrors(['file' => 'File bukan JSON yang valid: '.$e->getMessage()]);
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['file' => $e->getMessage()]);
        }

        return redirect()->route('admin.tryouts.edit', $tryout)->with('success', "Paket '{$tryout->title}' berhasil diimpor.");
    }
}
