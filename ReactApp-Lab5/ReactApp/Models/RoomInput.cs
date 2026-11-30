using System.ComponentModel.DataAnnotations;

namespace ReactApp.Models;

public sealed class RoomInput : IValidatableObject
{
    public static readonly string[] AllowedCategories =
    [
        "Стандарт",
        "Напівлюкс",
        "Люкс",
        "Апартаменти"
    ];

    [Required(ErrorMessage = "Вкажіть номер кімнати.")]
    [StringLength(10, MinimumLength = 1, ErrorMessage = "Номер: від 1 до 10 символів.")]
    public string Number { get; set; } = string.Empty;

    [Required(ErrorMessage = "Оберіть категорію.")]
    public string Category { get; set; } = string.Empty;

    [Range(1, 8, ErrorMessage = "Місткість: від 1 до 8 осіб.")]
    public int Capacity { get; set; }

    [Range(0, 50, ErrorMessage = "Поверх: від 0 до 50.")]
    public int Floor { get; set; }

    [Range(1, 100000, ErrorMessage = "Вартість ночі: від 1 до 100000 грн.")]
    public decimal PricePerNight { get; set; }

    public bool IsAvailable { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        var category = Category?.Trim() ?? string.Empty;
        if (!AllowedCategories.Contains(category, StringComparer.Ordinal))
        {
            yield return new ValidationResult(
                $"Категорія має бути однією з: {string.Join(", ", AllowedCategories)}.",
                [nameof(Category)]);
        }

        if (PricePerNight < 1m || PricePerNight > 100000m)
        {
            yield return new ValidationResult(
                "Вартість ночі має бути в межах від 1 до 100000 грн.",
                [nameof(PricePerNight)]);
        }

        if (decimal.Round(PricePerNight, 2) != PricePerNight)
        {
            yield return new ValidationResult(
                "Вартість ночі може містити не більше двох знаків після коми.",
                [nameof(PricePerNight)]);
        }
    }
}
