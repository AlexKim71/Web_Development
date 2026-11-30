using System.ComponentModel.DataAnnotations;

namespace Lab03_CrispAndClean_MVC.Models;

public class CleaningServiceItem
{
    public int Id { get; set; }

    [Required(ErrorMessage = "Вкажіть назву послуги")]
    [Display(Name = "Послуга / Виріб")]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "Вкажіть категорію чищення")]
    [Display(Name = "Категорія")]
    public string Category { get; set; } = string.Empty;

    [Display(Name = "Технологія / Режим")]
    public string TreatmentType { get; set; } = "Аквачистка";

    [Range(1, 100000, ErrorMessage = "Вкажіть коректну ціну")]
    [Display(Name = "Вартість (грн)")]
    public int Price { get; set; }

    public ICollection<CleaningOrder> Orders { get; set; } = new List<CleaningOrder>();
}
