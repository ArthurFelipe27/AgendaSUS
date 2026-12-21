document.addEventListener('DOMContentLoaded', () => {
    const cadastroForm = document.getElementById('cadastro-form');
    const API_URL_CADASTRO = '/api/usuarios';
    const API_URL_LOGIN = '/api/login';

    // --- Seleção dos Elementos do Formulário ---
    const nomeInput = document.getElementById('nome');
    const nomeSocialInput = document.getElementById('nomeSocial');
    const emailInput = document.getElementById('email');
    const cpfInput = document.getElementById('cpf');
    const senhaInput = document.getElementById('senha');
    const confirmaSenhaInput = document.getElementById('confirmaSenha');
    const dataNascimentoInput = document.getElementById('dataNascimento');
    const telefoneInput = document.getElementById('telefone');
    const sexoInput = document.getElementById('sexo');
    const cepInput = document.getElementById('cep');
    const raSelect = document.getElementById('regiao-administrativa');
    const numeroInput = document.getElementById('numero');
    const complementoInput = document.getElementById('complemento');

    // Seleção dos spans de validação
    const nomeValidation = document.getElementById('nome-validation');
    const emailValidation = document.getElementById('email-validation');
    const cpfValidation = document.getElementById('cpf-validation');
    const senhaValidation = document.getElementById('senha-validation');
    const confirmaSenhaValidation = document.getElementById('confirmaSenha-validation');
    const dataNascimentoValidation = document.getElementById('dataNascimento-validation');
    const telefoneValidation = document.getElementById('telefone-validation');
    const sexoValidation = document.getElementById('sexo-validation');
    const cepValidation = document.getElementById('cep-validation');

    // Critérios da senha
    const lengthCheck = document.getElementById('length-check');
    const numberCheck = document.getElementById('number-check');

    // --- Elementos do Aceite LGPD / ANPD ---
    const lgpdConsentBox = document.getElementById('lgpd-consent-box');
    const aceiteLgpdInput = document.getElementById('aceite-lgpd');
    const lgpdValidation = document.getElementById('lgpd-validation');
    const lgpdReadStatus = document.getElementById('lgpd-read-status');
    const btnAbrirLgpd = document.getElementById('btn-abrir-lgpd');
    const lgpdModal = document.getElementById('lgpd-modal');
    const lgpdTermsBody = document.getElementById('lgpd-terms-body');
    const lgpdScrollHint = document.getElementById('lgpd-scroll-hint');
    const btnFecharLgpdX = document.getElementById('btn-fechar-lgpd-x');
    const btnFecharLgpd = document.getElementById('btn-fechar-lgpd');
    const btnConfirmarLeituraLgpd = document.getElementById('btn-confirmar-leitura-lgpd');
    let lgpdReadCompleted = false;

    // --- Elementos do Wizard / Stepper ---
    const stepPanels = Array.from(cadastroForm.querySelectorAll('.wizard-step'));
    const stepTriggers = Array.from(cadastroForm.querySelectorAll('.wizard-step-trigger'));
    const btnPrevStep = document.getElementById('btn-prev-step');
    const btnNextStep = document.getElementById('btn-next-step');
    const submitButton = cadastroForm.querySelector('button[type="submit"]');

    const TOTAL_STEPS = stepPanels.length;
    let currentStep = 1;
    let maxUnlockedStep = 1;
    const completedSteps = new Set();

    // Mapeamento dos campos do DTO (UsuarioCadastroDTO) para inputs e spans
    const backendFieldMap = {
        nome: { input: nomeInput, validation: nomeValidation },
        nomeSocial: { input: nomeSocialInput, validation: null },
        dataNascimento: { input: dataNascimentoInput, validation: dataNascimentoValidation },
        sexo: { input: sexoInput, validation: sexoValidation },
        telefone: { input: telefoneInput, validation: telefoneValidation },
        cep: { input: cepInput, validation: cepValidation },
        cidade: { input: raSelect, validation: null },
        numero: { input: numeroInput, validation: null },
        complemento: { input: complementoInput, validation: null },
        email: { input: emailInput, validation: emailValidation },
        cpf: { input: cpfInput, validation: cpfValidation },
        senha: { input: senhaInput, validation: senhaValidation }
    };

    // --- Funções Auxiliares de Validação ---

    function clearValidationStatus(inputElement, validationElement) {
        inputElement.classList.remove('input-invalid', 'input-valid');
        if (validationElement) validationElement.textContent = '';
        if (inputElement.tagName === 'SELECT') {
            inputElement.style.borderColor = '';
        }
    }

    function setValidationStatus(inputElement, validationElement, isValid, message = '') {
        if (isValid) {
            inputElement.classList.remove('input-invalid');
            inputElement.classList.add('input-valid');
            if (validationElement) validationElement.textContent = '';
        } else {
            inputElement.classList.remove('input-valid');
            inputElement.classList.add('input-invalid');
            if (validationElement) validationElement.textContent = message;
        }

        if (inputElement.tagName === 'SELECT') {
            inputElement.style.borderColor = isValid ? 'var(--cor-sucesso)' : 'var(--cor-perigo)';
        }
    }

    function validateNome() {
        const isValid = nomeInput.value.trim().length > 2;
        setValidationStatus(nomeInput, nomeValidation, isValid, isValid ? '' : 'Nome deve ter pelo menos 3 caracteres.');
        return isValid;
    }

    function validateEmail() {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const isValid = emailRegex.test(emailInput.value.trim());
        setValidationStatus(emailInput, emailValidation, isValid, isValid ? '' : 'E-mail inválido.');
        return isValid;
    }

    function validateCPF(cpf) {
        cpf = cpf.replace(/[^\d]+/g, '');
        if (cpf === '' || cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
        let add = 0;
        for (let i = 0; i < 9; i++) add += parseInt(cpf.charAt(i), 10) * (10 - i);
        let rev = 11 - (add % 11);
        if (rev === 10 || rev === 11) rev = 0;
        if (rev !== parseInt(cpf.charAt(9), 10)) return false;
        add = 0;
        for (let i = 0; i < 10; i++) add += parseInt(cpf.charAt(i), 10) * (11 - i);
        rev = 11 - (add % 11);
        if (rev === 10 || rev === 11) rev = 0;
        if (rev !== parseInt(cpf.charAt(10), 10)) return false;
        return true;
    }

    function formatCPF(cpf) {
        cpf = cpf.replace(/\D/g, '');
        if (cpf.length > 11) cpf = cpf.substring(0, 11);
        cpf = cpf.replace(/(\d{3})(\d)/, '$1.$2');
        cpf = cpf.replace(/(\d{3})(\d)/, '$1.$2');
        cpf = cpf.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
        return cpf;
    }

    function handleCPFInput() {
        cpfInput.value = formatCPF(cpfInput.value);
        let isValid = false;
        if (cpfInput.value.length === 14) {
            isValid = validateCPF(cpfInput.value);
        }
        const message = isValid
            ? ''
            : (cpfInput.value.length < 14 ? 'CPF incompleto.' : 'CPF inválido.');
        setValidationStatus(cpfInput, cpfValidation, isValid, message);
        return isValid;
    }

    function validatePasswordCriteria() {
        const senha = senhaInput.value;
        const hasMinLength = senha.length >= 6;
        const hasNumber = /\d/.test(senha);

        lengthCheck.classList.toggle('valid', hasMinLength);
        numberCheck.classList.toggle('valid', hasNumber);

        const isValid = hasMinLength && hasNumber;
        const message = !isValid ? 'A senha deve ter pelo menos 6 caracteres e conter um número.' : '';
        setValidationStatus(senhaInput, senhaValidation, isValid, message);
        return isValid;
    }

    function validatePasswordMatch() {
        const senha = senhaInput.value;
        const confirmaSenha = confirmaSenhaInput.value;
        const isSenhaPrincipalValid = validatePasswordCriteria();
        const isValid = isSenhaPrincipalValid && confirmaSenha.length > 0 && senha === confirmaSenha;
        let message = '';
        if (!confirmaSenha.length) {
            message = 'Confirme sua senha.';
        } else if (senha !== confirmaSenha) {
            message = 'As senhas não coincidem.';
        }
        setValidationStatus(confirmaSenhaInput, confirmaSenhaValidation, isValid, isValid ? '' : message);
        return isValid;
    }

    function validateDataNascimento() {
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);
        const dataNasc = new Date(dataNascimentoInput.value + 'T00:00:00');
        const isValid = Boolean(dataNascimentoInput.value) && !Number.isNaN(dataNasc.getTime()) && dataNasc <= hoje;
        setValidationStatus(dataNascimentoInput, dataNascimentoValidation, isValid, isValid ? '' : 'Data inválida ou futura.');
        return isValid;
    }

    function formatTelefone(telefone) {
        telefone = telefone.replace(/\D/g, '');
        if (telefone.length > 11) telefone = telefone.substring(0, 11);
        if (telefone.length > 10) {
            telefone = telefone.replace(/^(\d{2})(\d{5})(\d{4}).*/, '($1) $2-$3');
        } else if (telefone.length > 6) {
            telefone = telefone.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
        } else if (telefone.length > 2) {
            telefone = telefone.replace(/^(\d{2})(\d*)/, '($1) $2');
        } else if (telefone.length > 0) {
            telefone = telefone.replace(/^(\d*)/, '($1');
        }
        return telefone;
    }

    function handleTelefoneInput() {
        telefoneInput.value = formatTelefone(telefoneInput.value);
        const digitos = telefoneInput.value.replace(/\D/g, '');
        const isValid = digitos.length === 10 || digitos.length === 11;
        setValidationStatus(telefoneInput, telefoneValidation, isValid, isValid ? '' : 'Telefone inválido.');
        return isValid;
    }

    function validateSexo() {
        const isValid = sexoInput.value !== '';
        setValidationStatus(sexoInput, sexoValidation, isValid, isValid ? '' : 'Selecione um gênero.');
        return isValid;
    }

    function formatCEP(cep) {
        cep = cep.replace(/\D/g, '');
        if (cep.length > 8) cep = cep.substring(0, 8);
        cep = cep.replace(/^(\d{5})(\d)/, '$1-$2');
        return cep;
    }

    function handleCEPInput() {
        cepInput.value = formatCEP(cepInput.value);
        const digitos = cepInput.value.replace(/\D/g, '');

        // CEP é opcional: vazio fica neutro e válido; preenchido exige exatamente 8 dígitos
        if (digitos.length === 0) {
            clearValidationStatus(cepInput, cepValidation);
            return true;
        }

        const isValid = digitos.length === 8;
        setValidationStatus(cepInput, cepValidation, isValid, isValid ? '' : 'CEP deve conter 8 dígitos.');
        return isValid;
    }

    function marcarLeituraLgpdConcluida() {
        lgpdReadCompleted = true;
        if (aceiteLgpdInput) aceiteLgpdInput.disabled = false;
        if (btnConfirmarLeituraLgpd) btnConfirmarLeituraLgpd.disabled = false;
        if (lgpdReadStatus) {
            lgpdReadStatus.textContent = 'Leitura concluída';
            lgpdReadStatus.classList.add('is-read');
        }
        if (lgpdScrollHint) {
            lgpdScrollHint.textContent = 'Leitura concluída! Você já pode confirmar o aceite.';
            lgpdScrollHint.classList.add('is-ready');
        }
    }

    function verificarRolagemLgpd() {
        if (!lgpdTermsBody || lgpdReadCompleted) return;
        const chegouAoFinal = lgpdTermsBody.scrollTop + lgpdTermsBody.clientHeight >= lgpdTermsBody.scrollHeight - 16;
        if (chegouAoFinal) {
            marcarLeituraLgpdConcluida();
        }
    }

    function abrirModalLgpd() {
        if (!lgpdModal) return;
        lgpdModal.hidden = false;
        lgpdModal.classList.remove('wizard-hidden');
        document.body.style.overflow = 'hidden';
        if (lgpdTermsBody) {
            lgpdTermsBody.scrollTop = 0;
            lgpdTermsBody.focus();
            // Caso a tela seja grande o suficiente para exibir todo o texto sem barra de rolagem
            requestAnimationFrame(verificarRolagemLgpd);
        }
    }

    function fecharModalLgpd(retornarFocoParaAceite = false) {
        if (!lgpdModal || lgpdModal.hidden) return;
        lgpdModal.classList.add('wizard-hidden');
        lgpdModal.hidden = true;
        document.body.style.overflow = '';
        if (retornarFocoParaAceite && aceiteLgpdInput && !aceiteLgpdInput.disabled) {
            aceiteLgpdInput.focus();
        } else if (btnAbrirLgpd) {
            btnAbrirLgpd.focus();
        }
    }

    function validateLgpdConsent() {
        if (!aceiteLgpdInput) return true;
        const isValid = lgpdReadCompleted && aceiteLgpdInput.checked;
        let message = '';
        if (!lgpdReadCompleted) {
            message = 'Abra e leia os Termos de Uso e Privacidade até o final para aceitar.';
        } else if (!aceiteLgpdInput.checked) {
            message = 'Você precisa marcar o aceite dos Termos de Uso e Privacidade para concluir.';
        }
        if (lgpdConsentBox) {
            lgpdConsentBox.classList.toggle('input-valid', isValid);
            lgpdConsentBox.classList.toggle('input-invalid', !isValid);
        }
        if (lgpdValidation) lgpdValidation.textContent = isValid ? '' : message;
        return isValid;
    }

    // --- Navegação e Validação do Wizard ---

    function getStepOfElement(element) {
        if (!element) return currentStep;
        const fieldset = element.closest('.wizard-step');
        return fieldset ? Number(fieldset.dataset.step) : currentStep;
    }

    function updateStepperUI() {
        stepPanels.forEach(panel => {
            const stepNum = Number(panel.dataset.step);
            const isActive = stepNum === currentStep;
            panel.classList.toggle('is-active', isActive);
            panel.setAttribute('aria-hidden', String(!isActive));
        });

        stepTriggers.forEach(trigger => {
            const stepNum = Number(trigger.dataset.stepTarget);
            const badge = trigger.querySelector('[data-step-badge]');
            const status = trigger.querySelector('[data-step-status]');
            const isActive = stepNum === currentStep;
            const isCompleted = completedSteps.has(stepNum) && !isActive;
            const isClickable = !isActive && (stepNum < currentStep || stepNum <= maxUnlockedStep);

            trigger.classList.toggle('is-active', isActive);
            trigger.classList.toggle('is-completed', isCompleted);
            trigger.classList.toggle('is-clickable', isClickable);
            trigger.disabled = !isActive && !isClickable;

            if (isActive) {
                trigger.setAttribute('aria-current', 'step');
            } else {
                trigger.removeAttribute('aria-current');
            }

            if (badge) {
                badge.textContent = isCompleted ? '✓' : String(stepNum);
            }
            if (status) {
                if (isActive) {
                    status.textContent = 'Etapa atual';
                } else if (isCompleted) {
                    status.textContent = 'Concluída';
                } else {
                    status.textContent = stepNum === 2 ? 'Opcional' : 'Pendente';
                }
            }
        });

        const isFirstStep = currentStep === 1;
        const isLastStep = currentStep === TOTAL_STEPS;

        btnPrevStep.classList.toggle('wizard-hidden', isFirstStep);
        btnPrevStep.hidden = isFirstStep;

        btnNextStep.classList.toggle('wizard-hidden', isLastStep);
        btnNextStep.hidden = isLastStep;

        if (submitButton) {
            submitButton.classList.toggle('wizard-hidden', !isLastStep);
            submitButton.hidden = !isLastStep;
        }
    }

    function goToStep(stepNumber) {
        if (stepNumber < 1 || stepNumber > TOTAL_STEPS) return;
        currentStep = stepNumber;
        updateStepperUI();
    }

    function focusFieldInStep(inputElement) {
        if (!inputElement) return;
        const targetStep = getStepOfElement(inputElement);
        if (targetStep !== currentStep) {
            goToStep(targetStep);
        }
        inputElement.focus();
    }

    function validateStep1() {
        const isNomeValid = validateNome();
        const isDataNascimentoValid = validateDataNascimento();
        const isSexoValid = validateSexo();
        const isTelefoneValid = handleTelefoneInput();
        return isNomeValid && isDataNascimentoValid && isSexoValid && isTelefoneValid;
    }

    function validateStep2() {
        return handleCEPInput();
    }

    function validateStep3() {
        const isEmailValid = validateEmail();
        const isCPFValid = handleCPFInput();
        const isSenhaValid = validatePasswordCriteria();
        const isConfirmaSenhaValid = validatePasswordMatch();
        const isLgpdValid = validateLgpdConsent();
        return isEmailValid && isCPFValid && isSenhaValid && isConfirmaSenhaValid && isLgpdValid;
    }

    function validateStepByNumber(stepNumber) {
        if (stepNumber === 1) return validateStep1();
        if (stepNumber === 2) return validateStep2();
        if (stepNumber === 3) return validateStep3();
        return true;
    }

    function handleNextStep() {
        if (currentStep === 1) {
            if (!validateStep1()) {
                showToast('Preencha corretamente os dados pessoais para continuar.', 'error');
                const firstInvalid = stepPanels[0].querySelector('.input-invalid');
                focusFieldInStep(firstInvalid);
                return;
            }
            completedSteps.add(1);
            maxUnlockedStep = Math.max(maxUnlockedStep, 2);
            goToStep(2);
            return;
        }

        if (currentStep === 2) {
            if (!validateStep2()) {
                showToast('Informe um CEP válido com 8 dígitos ou deixe o campo em branco.', 'error');
                focusFieldInStep(cepInput);
                return;
            }
            completedSteps.add(2);
            maxUnlockedStep = Math.max(maxUnlockedStep, 3);
            goToStep(3);
        }
    }

    function handlePrevStep() {
        if (currentStep > 1) {
            goToStep(currentStep - 1);
        }
    }

    // Foco inteligente em erros 400 (Bean Validation) e 409 (CPF/E-mail duplicado) da API
    async function applyApiErrorsAndFocus(clonedResponse) {
        try {
            const errorData = await clonedResponse.json();
            let firstInvalidInput = null;

            if (Array.isArray(errorData) && errorData.length > 0) {
                errorData.forEach(item => {
                    const mapped = backendFieldMap[item.field];
                    if (mapped && mapped.input) {
                        setValidationStatus(mapped.input, mapped.validation, false, item.message || 'Campo inválido.');
                        if (!firstInvalidInput) {
                            firstInvalidInput = mapped.input;
                        }
                    }
                });
            } else if (errorData && typeof errorData.message === 'string') {
                const msgLower = errorData.message.toLowerCase();
                if (msgLower.includes('cpf')) {
                    setValidationStatus(cpfInput, cpfValidation, false, errorData.message);
                    firstInvalidInput = cpfInput;
                } else if (msgLower.includes('e-mail') || msgLower.includes('email')) {
                    setValidationStatus(emailInput, emailValidation, false, errorData.message);
                    firstInvalidInput = emailInput;
                }
            }

            if (firstInvalidInput) {
                focusFieldInStep(firstInvalidInput);
            }
        } catch (e) {
            // Resposta não JSON: handleApiError já trata o toast genérico
        }
    }

    // --- Event Listeners dos Campos (sem validação na abertura da página) ---
    nomeInput.addEventListener('input', validateNome);
    emailInput.addEventListener('input', validateEmail);
    cpfInput.addEventListener('input', handleCPFInput);
    senhaInput.addEventListener('input', () => {
        validatePasswordCriteria();
        if (confirmaSenhaInput.value.length > 0) {
            validatePasswordMatch();
        }
    });
    confirmaSenhaInput.addEventListener('input', validatePasswordMatch);
    dataNascimentoInput.addEventListener('change', validateDataNascimento);
    dataNascimentoInput.addEventListener('blur', validateDataNascimento);
    telefoneInput.addEventListener('input', handleTelefoneInput);
    sexoInput.addEventListener('change', validateSexo);
    cepInput.addEventListener('input', handleCEPInput);

    // --- Event Listeners do Modal / Aceite LGPD ---
    if (btnAbrirLgpd) btnAbrirLgpd.addEventListener('click', abrirModalLgpd);
    if (btnFecharLgpdX) btnFecharLgpdX.addEventListener('click', () => fecharModalLgpd(false));
    if (btnFecharLgpd) btnFecharLgpd.addEventListener('click', () => fecharModalLgpd(false));
    if (lgpdTermsBody) lgpdTermsBody.addEventListener('scroll', verificarRolagemLgpd);

    if (lgpdModal) {
        lgpdModal.addEventListener('click', (event) => {
            if (event.target === lgpdModal) {
                fecharModalLgpd(false);
            }
        });
    }

    if (btnConfirmarLeituraLgpd) {
        btnConfirmarLeituraLgpd.addEventListener('click', () => {
            if (!lgpdReadCompleted) return;
            aceiteLgpdInput.disabled = false;
            aceiteLgpdInput.checked = true;
            validateLgpdConsent();
            fecharModalLgpd(true);
        });
    }

    if (aceiteLgpdInput) {
        aceiteLgpdInput.addEventListener('change', validateLgpdConsent);
    }

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && lgpdModal && !lgpdModal.hidden) {
            fecharModalLgpd(false);
        }
    });

    // --- Event Listeners do Wizard ---
    btnNextStep.addEventListener('click', handleNextStep);
    btnPrevStep.addEventListener('click', handlePrevStep);

    stepTriggers.forEach(trigger => {
        trigger.addEventListener('click', () => {
            const targetStep = Number(trigger.dataset.stepTarget);
            if (targetStep === currentStep) return;

            // Voltar para etapa anterior é sempre permitido sem bloquear edição
            if (targetStep < currentStep) {
                goToStep(targetStep);
                return;
            }

            // Avançar via stepper para etapa já desbloqueada revalida etapas intermediárias
            if (targetStep <= maxUnlockedStep) {
                for (let step = currentStep; step < targetStep; step++) {
                    if (!validateStepByNumber(step)) {
                        showToast('Corrija os campos da etapa atual antes de avançar.', 'error');
                        const panel = stepPanels[step - 1];
                        const firstInvalid = panel ? panel.querySelector('.input-invalid') : null;
                        focusFieldInStep(firstInvalid);
                        return;
                    }
                    completedSteps.add(step);
                }
                goToStep(targetStep);
            }
        });
    });

    // Intercepta Enter nas Etapas 1 e 2 para avançar em vez de submeter o form prematuramente
    cadastroForm.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        if (currentStep >= TOTAL_STEPS) return;
        const tag = event.target && event.target.tagName;
        if (tag === 'BUTTON' || tag === 'TEXTAREA') return;

        event.preventDefault();
        handleNextStep();
    });

    // Inicializa apenas a UI do stepper (sem disparar validações)
    updateStepperUI();

    // --- Lógica de Submissão Final (Etapa 3) ---
    cadastroForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        // Impede submissão prematura caso o evento submit seja disparado antes da Etapa 3
        if (currentStep < TOTAL_STEPS) {
            handleNextStep();
            return;
        }

        const isStep1Valid = validateStep1();
        const isStep2Valid = validateStep2();
        const isStep3Valid = validateStep3();

        if (!isStep1Valid || !isStep2Valid || !isStep3Valid) {
            showToast('Por favor, corrija os campos inválidos.', 'error');
            const firstInvalidInput = cadastroForm.querySelector('input.input-invalid, select.input-invalid');
            if (firstInvalidInput) {
                focusFieldInStep(firstInvalidInput);
            } else if (!lgpdReadCompleted && btnAbrirLgpd) {
                focusFieldInStep(btnAbrirLgpd);
            } else if (aceiteLgpdInput) {
                focusFieldInStep(aceiteLgpdInput);
            }
            return;
        }

        const cadastroData = {
            nome: nomeInput.value.trim(),
            email: emailInput.value.trim(),
            cpf: cpfInput.value.replace(/\D/g, ''),
            senha: senhaInput.value,
            dataNascimento: dataNascimentoInput.value,
            telefone: telefoneInput.value.replace(/\D/g, ''),
            sexo: sexoInput.value,
            nomeSocial: nomeSocialInput.value.trim() || null,
            cep: cepInput.value.replace(/\D/g, '') || null,
            cidade: raSelect.value || null,
            estado: 'DF',
            numero: numeroInput.value.trim() || null,
            complemento: complementoInput.value.trim() || null
        };

        try {
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = 'Enviando...';
            }

            // 1. Realiza o cadastro
            const responseCadastro = await fetch(API_URL_CADASTRO, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(cadastroData)
            });

            if (!responseCadastro.ok) {
                const clonedResponse = responseCadastro.clone();
                await handleApiError(responseCadastro, null);
                await applyApiErrorsAndFocus(clonedResponse);
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = 'Finalizar Cadastro';
                }
                return;
            }

            showToast('Cadastro realizado! Fazendo login...', 'success');

            // 2. Auto-login após cadastro bem-sucedido
            const responseLogin = await fetch(API_URL_LOGIN, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: emailInput.value.trim(), senha: senhaInput.value })
            });

            if (!responseLogin.ok) {
                showToast('Login automático falhou. Por favor, tente fazer login manualmente.', 'error');
                setTimeout(() => { window.location.href = 'login.html'; }, 2000);
                return;
            }

            // 3. Salva token e redireciona para o dashboard do paciente
            const tokenData = await responseLogin.json();
            localStorage.setItem('jwtToken', tokenData.token);
            localStorage.setItem('userName', tokenData.nome);
            window.location.href = 'paciente_dashboard.html';
        } catch (error) {
            console.error('Erro de rede no fluxo de cadastro:', error);
            showToast('Não foi possível conectar ao servidor.', 'error');
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = 'Finalizar Cadastro';
            }
        }
    });
});
