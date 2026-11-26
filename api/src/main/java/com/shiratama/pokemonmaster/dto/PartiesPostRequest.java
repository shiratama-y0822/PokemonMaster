package com.shiratama.pokemonmaster.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record PartiesPostRequest(
        @NotNull(message = "ボックス番号を入力してください。") @Positive(message = "ボックス番号は1以上で入力してください。") Integer boxId,
        @NotNull @Min(1) @Max(6) Integer position) {
}
