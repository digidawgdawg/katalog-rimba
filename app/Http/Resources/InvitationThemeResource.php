<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InvitationThemeResource extends JsonResource
{
    public static $wrap = null;

    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'schema_version' => 1,
            'slug' => $this->resource['slug'],
            'published_at' => $this->resource['published_at'],
            'content' => $this->resource['content'],
        ];
    }
}
