package com.shiratama.pokemonmaster.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PartiesNamePutRequest(
    @NotBlank(message = "パーティ名を入力してください。") @Size(max = 16, message = "パーティ名は16文字以内で入力してください。") String partyName) {
}