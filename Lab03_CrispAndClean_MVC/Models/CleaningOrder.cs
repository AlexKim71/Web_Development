using System.ComponentModel.DataAnnotations;

namespace Lab03_CrispAndClean_MVC.Models;

public class CleaningOrder
{
    [Key]
    public int OrderId { get; set; }

    [Required(ErrorMessage = "Вкажіть ПІБ клієнта")]
    [Display(Name = "Клієнт (ПІБ)")]
    public string CustomerName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Вкажіть адресу")]
    [Display(Name = "Адреса")]
    public string Address { get; set; } = string.Empty;

    [Required(ErrorMessage = "Вкажіть контактний телефон")]
    [Display(Name = "Телефон")]
    public string ContactPhone { get; set; } = string.Empty;

    [Range(1, 500, ErrorMessage = "Кількість одиниць від 1 до 500")]
    [Display(Name = "Кількість речей")]
    public int Quantity { get; set; } = 1;

    [Display(Name = "Статус замовлення")]
    public string Status { get; set; } = "Прийнято";

    [Display(Name = "Дата прийому")]
    public DateTime CreatedAt { get; set; } = DateTime.Now;

    [Display(Name = "Послуга")]
    public int CleaningServiceItemId { get; set; }

    public CleaningServiceItem? CleaningServiceItem { get; set; }
}
